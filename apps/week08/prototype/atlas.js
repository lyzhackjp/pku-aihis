/* 候选，未经教师确认。第八周 4.2、4.4、5.1–5.3。 */
(() => {
  'use strict';
  const W=window.W8,G=window.W8L4;
  const {Opening,words,btn,group,select,line,box,band,split,jump}=window.W8Opening;
  const {esc:e,store,download,register}=window.Deck;
  const pub=()=>W.Pack.pub()||{}, extra=()=>W.Pack.local()?.extra||{};
  Object.assign(words,{
    审图号:'核查底图出处与审核标识。叠加的数据、年代和使用范围还要另查。',
    时间切片:'先定窗口宽度，再把年份落在窗口内的记录放在一起。',
    时序网络:'每条边带着时间。静态图上有路，依时间次序却未必能走通。',
    时间序列分析:'对按时间排列的观测值考察趋势或周期。先核年份、间隔和缺失。'
  });
  const cap=t=>`<div class="o-caption">${t}</div>`, head=t=>`<h3>${t}</h3>`;
  const lead=t=>`<p class="i-call">${t}</p>`, row=(...a)=>`<div class="o-row">${a.join('')}</div>`;
  const strip=(...a)=>`<div class="i-strip">${a.join('')}</div>`;
  const act=(k,t)=>btn(k,'',t,null,'i-go');
  const field=(k,t,v,attr='')=>`<label class="o-select"><span>${t}</span><input data-field="${k}" aria-label="${t}" value="${e(v)}" ${attr}></label>`;
  const pick=(k,t,a,i)=>select(k,t,a.map((x,j)=>[j,x]),i);
  const idx=(i,n)=>Math.max(0,Math.min(Math.trunc(+i||0),n-1));
  const turn=(k,i,n,t='段')=>n<=1?'':row(btn(k,(i+n-1)%n,'上一'+t,null,'','prev'),`${i+1} / ${n}`,btn(k,(i+1)%n,'下一'+t,null,'','next'));
  const fragment=(s,k,v,n=70)=>{const chunks=split(v,n),j=idx(s[k],chunks.length);return line(e(chunks[j]||'未载。'))+turn(k,j,chunks.length);};
  const checklist=(s,items)=>`<div class="a-check">${items.map((x,i)=>`<label><input data-field="tick${i}" type="checkbox" ${s['tick'+i]?'checked':''}> ${x}</label>`).join('')}</div>`;
  const coord=(x,y)=>`${x.toFixed(5)}°　${y.toFixed(5)}°`;
  class Page extends Opening {
    setup(){
      this.classList.add('inquiry','evidence','atlas');
      const alias={bukan:0,text:3,era:4};
      if(!this.tabs[+this.s.tab])this.s.tab=Object.hasOwn(alias,this.s.tab)?alias[this.s.tab]:0;
      this.addEventListener('click',ev=>{
        const id=ev.target.closest('[data-pt]')?.dataset.pt;
        if(id!=null)this.point?.(id);
      });
    }
  }

  // D17 两套数据互不回填。导出另画无瓦片的经纬网，避免携带在线服务的参数。
  const demo=[['甲',114.3,34.8,'表一','州'],['乙',116.4,39.9,'表一','县'],['丙',112.5,37.9,'表二','县']]
    .map(([name,lng,lat,src,type])=>({name,lng,lat,src,type,quote:'教学构造，无史料出处'}));
  function places(){
    return Object.entries(G.gazetteerRef()).map(([name,p])=>({name,lng:p.lng,lat:p.lat,src:p.item.src,
      quote:p.item.quote,sys:p.sys_id,type:p['feature type']||'未标'}));
  }
  function displacement(p){
    const [x,y]=G.wgs2gcj(p.lng,p.lat);
    return {x,y,d:Math.round(G.hav([p.lng,p.lat],[x,y])*1000)};
  }
  function offsetChart(p,show){
    const {x,y,d}=displacement(p);
    const dx=(x-p.lng)*111200*Math.cos(p.lat*Math.PI/180),dy=(y-p.lat)*111200;
    const scale=125/Math.max(500,Math.abs(dx),Math.abs(dy)*1.6);
    const a=150+(show?dx*scale:0),b=110-(show?dy*scale:0);
    return `<svg class="a-shift" viewBox="0 0 360 220" role="img" aria-label="北向上，东向右。错开 ${show?d:0} 米">
      <path stroke="#adbfba" stroke-dasharray="4 4" d="M12 110H348M150 12V208"/>
      <path stroke="#bb5327" stroke-width="3" d="M150 110L${a} ${b}"/>
      <circle cx="150" cy="110" r="10" fill="#12655e"/><circle cx="${a}" cy="${b}" r="6" fill="#be5123"/>
      <path d="M15 197v6h${250*scale}v-6" stroke="#174446" stroke-width="2" fill="none"/>
      <text x="16" y="188">250 米</text><text x="15" y="26">北 ↑</text></svg>`;
  }
  function scatter(rows){
    const range=k=>{const a=rows.map(r=>r[k]),lo=Math.min(...a),hi=Math.max(...a);return n=>hi===lo?.5:(n-lo)/(hi-lo);};
    const x=range('lng'),y=range('lat');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="420" viewBox="0 0 680 420">
      <text x="20" y="25">${rows[0].sys?'D16 · CHGIS':'教学构造'} · 经纬度分布示意（无底图，横纵轴分别缩放）</text>
      ${rows.map(p=>`<g transform="translate(${55+x(p.lng)*540},${355-y(p.lat)*290})"><circle r="5" fill="#12655e"/><text x="9">${e(p.name)}</text><title>${e(p.src)} ${coord(p.lng,p.lat)}</title></g>`).join('')}
      <text x="20" y="405">东经向右　北纬向上　·　教学练习</text></svg>`;
  }
  const csvCell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
  const csv=rs=>'\uFEFFname,lng,lat,source,chgis_type,sys_id,quote\r\n'+rs.map(r=>[r.name,r.lng,r.lat,r.src,r.type,r.sys,r.quote].map(csvCell).join(',')).join('\r\n');
  class Qgis extends Page {
    initial={crs:'wgs',color:'src',mode:'real',place:'',tool:0};
    terms=['坐标参照系','坐标误差'];
    tabs=['点表','偏移','着色','工具','出图'];
    setup(){
      super.setup();
      // 公共跳转处理器进入 D16 前，先让原句签显示屏上正在看的真实点。
      this.addEventListener('click',ev=>{
        if(ev.target.closest('[data-o="visit"][data-v="D16"]')&&this.s.mode==='real'){
          const name=this.querySelector('select[data-field="place"]')?.value;
          this.locate(this.closest('deck-container').querySelector('gazetteer-lab'),name);
        }
      },true);
      this.onShow=()=>{
        const yr=store.get('w8/D16',{}).yr??'1050';
        if(this.s.mode==='real'&&!this.started){
          this.started=true;
          G.ensureTG(yr).finally(()=>this.render());
        }
        this.render();
      };
      if(this.closest('.current'))this.onShow();
    }
    onQueryProgress(yr){
      if(this.s?.mode==='real'&&this.closest('.current')&&yr===(store.get('w8/D16',{}).yr??'1050'))this.render();
    }
    locate(target,name){
      if(this.s.mode!=='real'||!target?.s||!G.D16_ITEMS.some(x=>x.name===name))return;
      target.s.tab=0;
      target.update('sel',name);
    }
    point(id){this.update('place',id);}
    update(k,v){
      if(k==='mode')this.s.place='';
      if(k==='load'){
        const yr=store.get('w8/D16',{}).yr??'1050';
        this.loading=true;this.render();
        const queries=[...new Set(G.D16_ITEMS.flatMap(it=>it.q))];
        return (async()=>{for(const name of queries){
          try{await G.tgFetch(name,yr);}catch{ /* 保留已有结果，仍可回 D16 分名核对。 */ }
        }})().finally(()=>{this.loading=false;this.render();});
      }
      if(k==='csv'||k==='svg'){
        const rs=this.s.mode==='real'?places():demo;
        if(rs.length)return k==='csv'?download('地点.csv',csv(rs),'text/csv'):download('地点示意.svg',scatter(rs),'image/svg+xml');
      }
      super.update(k,v);
    }
    view(tab){
      const s=this.s,real=s.mode==='real',rs=real?places():demo,year=store.get('w8/D16',{}).yr??'1050';
      const progress=G.tgStatus(year),pending=real&&(this.loading||progress.pending);
      const p=rs.find(x=>x.name===s.place)||rs[0];
      const top=strip(group('mode',[['real','D16 所选'],['demo','教学构造']],s.mode),
        p?select('place','地点',rs.map(x=>[x.name,x.name]),p.name):'');
      if(tab==='工具'){
        const [t,detail,note]=G.QGIS_FLOW[idx(s.tool,8)],list=extra().shots?.qgis||[];
        const sh=list.find(x=>x.file===s.shot)||list[0];
        return box(cap('QGIS · 讲义 4.2')+pick('tool','功能',G.QGIS_FLOW.map(x=>x[0]),s.tool)+head(t)+line(e(detail))+line(e(note)),
          sh?select('shot','实操',list.map((x,i)=>[x.file,'图 '+(i+1)]),sh.file)+`<figure class="shot"><img src="${e(W.Pack.asset(sh.file))}" alt="${e(sh.caption)}" data-shotzoom="1"><figcaption>实际操作截图 · ${e(sh.caption)}</figcaption></figure>`:
          cap('实际操作截图仅随本机材料包提供')+head('要看点，还是要算区域？')+line('同表对看网络和地点可用 Palladio。按历史政区计数，要另核当年的边界，再做空间连接。')+line('用 QGIS 载入分隔文本，X 选经度，Y 选纬度。先确认数据采用的坐标参照系。'));
      }
      if(!p)return top+box(head(pending?'正在查询地名…':progress.failed?'查询未完成':'当前没有可用点')+line('只取 D16 已对账、有坐标且未排除的点。查询失败与没有对应地点要分开。'),
        cap('CHGIS · '+(year?e(year)+' 年':'不限年份'))+row(pending?'查询中…':act('load','查询公开地名'),jump('D16','回 D16'))+line('离线可切换到教学构造。'));
      const {x,y,d}=displacement(p),show=s.crs==='gcj';
      const tag=cap(real?(pending?'查询中 · 暂列 ':progress.failed?'部分未查全 · ':'')+'CHGIS · '+(year?e(year)+' 年':'不限年份')+' · '+e(p.sys):'教学构造 · 不写回 D16');
      if(tab==='点表')return top+box(tag+head(e(p.name)+'　'+e(p.type))+lead(coord(p.lng,p.lat))+line(e(p.src)+' · '+e(p.quote))+
        row(pending?'查询中…':act('csv','导出 '+rs.length+' 点 CSV'),jump('D16',real?'原文与候选':'回地名表')),
        cap('QGIS · 添加分隔文本图层')+head('X 取经度，Y 取纬度')+line('本例按 WGS 84 读入，选 EPSG:4326。若作图时直接套用另一种坐标，会差多远？')+btn('tab',1,'看偏移'));
      if(tab==='偏移')return top+box(offsetChart(p,show)+cap('青点为原值，橙点为比较值 · 局部放大'),
        tag+group('crs',[['wgs','同用 WGS 84'],['gcj','误叠 GCJ-02']],s.crs)+lead(`约 ${show?d:0} 米`)+
        line('原值　'+coord(p.lng,p.lat))+line('比较　'+(show?coord(x,y):coord(p.lng,p.lat)))+line('仅示意两套坐标数值之差。古地名本身的定位误差另计。'));
      if(tab==='着色'){
        const cats=[...new Set(rs.map(x=>x[s.color]))],color=x=>W.PALETTE[cats.indexOf(x[s.color])%W.PALETTE.length];
        return top+box(G.mapSvg(rs.map(q=>({...q,id:q.name,label:q.name,size:p===q?7:4,ring:p===q,color:color(q)})),{key:'d17',labels:false,w:430,h:260}),
          group('color',[['src','按出处'],['type','按类型']],s.color)+head(`<b style="color:${color(p)}">●</b> ${e(p.name)} · ${e(p[s.color])}`)+
          lead(`同类 ${rs.filter(x=>x[s.color]===p[s.color]).length} / ${rs.length} 点`)+line('切换字段后颜色会变。点的位置和原始记录都没变。'));
      }
      return top+box(head('出图前逐项检查')+checklist(s,['图例','比例尺','指北针','来源与地名出处','坐标系','底图与审图号']),
        tag+lead(`已查 ${Array.from({length:6},(_,i)=>s['tick'+i]).filter(Boolean).length} / 6 项`)+line('仅导出原坐标的分布示意，不附底图。正式制图请在 QGIS 中另核投影、图例和出处。')+
        (pending?'查询中…':act('svg','下载示意 SVG')));
    }
  }
  register('qgis-lab',Qgis);

  // D19 原表保持原序。用行号定位，重叠点可从同组逐个回读。
  const number=x=>(typeof x==='number'||(typeof x==='string'&&x.trim()))?Number(x):NaN;
  function pointData(m,swap){
    const rows=(m.rows||m.points||m.nodes||[]).map((r,i)=>{
      const a=m.kind==='network'?r.attrs||{}:r;
      const x=number(a.lng),y=number(a.lat),[lng,lat]=swap?[y,x]:[x,y];
      const reason=!Number.isFinite(lat)||!Number.isFinite(lng)?'缺失或非数值':
        Math.abs(lat)>90||Math.abs(lng)>180?'超出经纬范围':'';
      const ref=r.ref||a.ref||(m.id==='wang2022-shenzong'?'王裕华 2022 · Dataverse 5375359 · 人物 '+r.id:'未附出处');
      return {id:String(i),label:r.name||r.label||r.id||'未题名',lng,lat,raw:[a.lng,a.lat],reason,ref,
        prec:a.precision||'未标',key:reason?'':lng.toFixed(4)+', '+lat.toFixed(4)};
    });
    const groups=new Map(),good=[],bad=[];
    for(const p of rows){
      if(p.reason){bad.push(p);continue;}
      good.push(p);
      if(!groups.has(p.key))groups.set(p.key,[]);
      groups.get(p.key).push(p);
    }
    return {rows,good,bad,groups:[...groups.values()].sort((a,b)=>b.length-a.length)};
  }
  function leaflet(m,points,total,coast){
    // 只带点和说明。脚本文本与弹窗内容分别编码。
    const data=JSON.stringify(points.map(p=>[p.lat,p.lng,p.label+' ｜ '+p.ref])).replaceAll('<','\\u003c');
    const shore=JSON.stringify(coast.map(a=>a.map(([x,y])=>[+y,+x])));
    return `<!DOCTYPE html><html lang="zh"><meta charset="utf-8"><title>${e(m.title)}</title>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>body{font:16px system-ui}#m{height:82vh;background:#f7f9fa}</style>
<p>${e(m.title)} · ${e(m.card?.author||'')} ${e(m.card?.license||'')} · 原表 ${total} 行，绘出 ${points.length} 点。教学示意 · 不附天地图底图</p>
<div id="m">${points.length?'需联网加载 Leaflet 才能绘图。':'无可绘点，请核对经纬度。'}</div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>
const pts=${data},coast=${shore};
if(pts.length&&window.L){
  const el=document.getElementById('m');el.textContent='';
  const m=L.map(el,{preferCanvas:true});
  if(coast.length){
    const off=L.layerGroup(coast.map(l=>L.polyline(l,{color:'#8aa0b4',weight:1,interactive:false}))).addTo(m);
    const tiles=L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',{subdomains:'abcd',maxZoom:19,attribution:'© OpenStreetMap contributors © CARTO'});
    L.control.layers({'Natural Earth 海岸线示意':off,'CARTO 联网 · 仅练习':tiles}).addTo(m);
  }
  const g=L.featureGroup(pts.map(([y,x,t])=>{const p=document.createElement('span');p.textContent=t;return L.circleMarker([y,x],{radius:4}).bindPopup(p)})).addTo(m);
  m.fitBounds(g.getBounds(),{maxZoom:11});
}</script></html>`;
  }
  const titles={'wang2022-shenzong':'神宗朝亲属网','pleiades-peoples':'意大利 · 族群','pleiades-amphitheatres':'意大利 · 剧场',
    'cbdb-wanggui-excerpt':'王珪 · 公开节录','cbdb-wanggui':'王珪 · 课堂全表','toy-temporal':'时序网 · 构造'};
  const choose=(a,id,kind)=>strip(select('mat','材料',a.map(m=>[m.id,titles[m.id]||m.title]),id),
    `<button data-open-import="${kind}">导入${kind==='points'?'点表':'边表'}</button>`);
  const clearChecks=s=>{for(let i=0;i<6;i++)delete s['tick'+i];};
  class WebMap extends Page {
    terms=['坐标误差','审图号'];
    tabs=['点图','叠放','原行','核查'];
    initial={mat:'wang2022-shenzong',swap:false,coast:true,i:0,g:0,h:0};
    point(id){this.s.tab=2;this.update('i',id);}
    update(k,v){
      const s=this.s;
      if(k==='origin')return this.point(v);
      if(k==='export'){
        const m=W.Mat.get(s.mat);if(!m)return;
        const {good,rows}=pointData(m,String(s.swap)==='true');
        const coast=!G.SITE.public&&s.coast?pub().basemap?.coast||[]:[];
        return download('webmap.html',leaflet(m,good,rows.length,coast),'text/html');
      }
      if(k==='mat'){clearChecks(s);Object.assign(s,{g:0,h:0,i:0,details:0,stackRow:null});}
      if(k==='swap'){
        v=v==='true';
        if(v=== (String(s.swap)==='true'))return;
        clearChecks(s);
        // 原表不重排。叠放签尽量按原行找到换列后的同一点。
        const mat=W.Mat.get(s.mat);
        if(mat){
          const prev=pointData(mat,!v).groups;
          const group=prev[idx(s.g,prev.length)];
          const row=group?.[idx(s.h,group.length)]?.id??s.stackRow;
          s.stackRow=row;
          const next=pointData(mat,v).groups;
          const pos=next.findIndex(g=>g.some(x=>x.id===row));
          s.g=pos<0?0:pos;
          s.h=pos<0?0:next[pos].findIndex(x=>x.id===row);
        }
      }
      if(k==='g')s.h=0;
      if(k==='i')s.details=0;
      super.update(k,v);
    }
    view(tab){
      const s=this.s,list=[...W.Mat.list('network').filter(m=>m.nodes?.some(n=>n.attrs?.lat!=null)),...W.Mat.list('points')];
      const m=list.find(x=>x.id===s.mat),top=choose(list,s.mat,'points');
      if(!m)return top+line('所选材料未载入。请重新导入或另选。');
      const swap=String(s.swap)==='true',{rows,good,bad,groups}=pointData(m,swap);
      const control=group('swap',[['false','原列序'],['true','交换经纬度']],swap);
      const count=`表格 ${rows.length} 行，地图 ${good.length} 点`;
      const i=idx(s.i,rows.length),p=rows[i];
      if(!p)return top+head('点表没有记录。');
      if(tab==='点图'){
        const map=good.length?G.mapSvg(good.map(q=>({...q,size:2.9,color:'#0a605c'})),{key:'d19',w:450,h:278,labels:false,alpha:.55,coast:s.coast}):
          head('没有可绘点')+line('检查空值及范围。纬度应在 ±90° 内，经度应在 ±180° 内。');
        return top+box(map,control+lead(count)+band(good.length,rows.length)+
          line(`${bad.filter(x=>x.reason.startsWith('缺')).length} 行缺值或非数值，${bad.filter(x=>x.reason.startsWith('超')).length} 行越界。`)+
          line(swap?(bad.length?'疑似经纬度颠倒。换回原列再核。':'两列都在范围内。地点仍在原处吗？回原行查经纬度。'):'点击图上的点查出处。图像上的位置少于记录数时，查叠放。')+
          (!G.SITE.public&&!G.TDT().tk?`<label><input type="checkbox" data-field="coast" ${s.coast?'checked':''}> 显示海岸线</label>`:''));
      }
      if(tab==='叠放'){
        const j=idx(s.g,groups.length),a=groups[j];
        if(!a)return top+box(control,head('没有可比较的位置。'));
        const k=idx(s.h,a.length),q=a[k];
        return top+box(cap('经纬度各留四位小数 · '+(swap?'已交换':'原列序'))+lead(`${good.length} 点 → ${groups.length} 个位置`)+
          line(`${groups.filter(x=>x.length>1).length} 处有叠放。位置按记录数从多到少排列。`)+
          pick('g','位置',groups.map(g=>g[0].key+' · '+g.length+' 点'),j),
          head(`${a.length} 点叠在 ${e(q.key)}`)+line('表内第 '+(+q.id+1)+' 行 · '+e(String(q.label).slice(0,45)))+
          turn('h',k,a.length,'点')+btn('origin',q.id,'查这行来源')+line('同一坐标可能只精确到府州，不能据此判断住在同一处。'));
      }
      if(tab==='原行'){
        const url=/^https:\/\/pleiades\.stoa\.org\/places\/\d+\/?$/.test(p.ref);
        return top+box(pick('i','表内行',rows.map((x,j)=>(j+1)+' · '+x.label),i)+head(e(String(p.label).slice(0,40)))+
          line('原列　经 '+e(p.raw[0]??'空')+'　纬 '+e(p.raw[1]??'空'))+control,
          lead(p.reason||coord(p.lng,p.lat))+line('位置精度 '+e(p.prec)+' · rough 仅为概略位置。')+
          (url?`<a href="${e(p.ref)}" target="_blank" rel="noopener noreferrer">Pleiades · ${e(p.ref.split('/').filter(Boolean).at(-1))} ↗</a>`:fragment(s,'details',p.ref))+
          line('先辨籍贯、任所与葬地。查历史政区须另定年份。'));
      }
      return top+box(head('交给智能体后，查四件事')+checklist(s,['行数与点数','经纬列序','原文与出处','底图来源及审图号']),
        cap(swap?'已交换经纬度':'原列序')+lead(count)+line(G.TDT().tk?'当前底图为天地图，另核图上标识。':'未配置天地图。练习图不能直接用作发表用图。')+
        line('网页含可绘点与出处，需联网加载 Leaflet，不附天地图或访问参数。自行导入的材料请只留本机。')+act('export','导出网页'));
    }
  }
  register('webmap-lab',WebMap);

  // D20 只建立有记录的窗口。声明只用于读数，原值与原行始终可查。
  const tokens=x=>String(x).split(/[,，\s]+/).filter(Boolean);
  function years(m,s){
    const miss=s.miss??(m.declare?.missing_time||[]).join(','),sus=s.suspect??(m.declare?.suspect_time||[]).join(',');
    const M=new Set(tokens(miss)),S=new Set(tokens(sus)),w=[5,10,20].includes(+s.width)?+s.width:10;
    const raw=new Map(),bins=new Map();
    const all=m.edges.map((edge,i)=>{
      const r=String(edge.time_raw??edge.time??''),v=r.trim();
      const y=/^[+-]?\d{1,6}$/.test(v)&&!M.has(v)?Number(v):null;
      const obj={edge,i,r,y,flag:y!==null&&S.has(v)};
      raw.set(r,(raw.get(r)||0)+1);
      if(y!==null){
        const b=Math.floor(y/w)*w;
        if(!bins.has(b))bins.set(b,[]);
        bins.get(b).push(obj);
      }
      return obj;
    });
    const dated=all.filter(x=>x.y!==null),slices=[...bins].sort(([a],[b])=>a-b);
    const vals=[...raw].sort((a,b)=>b[1]-a[1]);
    return {all,dated,slices,vals,miss,sus,w};
  }
  function route(edges,src,dest){
    const paths=new Map([[src,[]]]);
    for(const edge of [...edges].sort((a,b)=>a.time-b.time)){
      for(const [a,b] of [[edge.s,edge.t],[edge.t,edge.s]]){
        const path=paths.get(a);
        if(path&&(path.at(-1)?.time??-Infinity)<edge.time&&!paths.has(b))paths.set(b,[...path,{a,b,time:edge.time}]);
      }
    }
    return paths.get(dest);
  }
  const excerpt='cbdb-wanggui-excerpt',full='cbdb-wanggui';
  const bar=(t,n,total)=>`<div class="i-bar"><span>${e(t)}</span>${band(n,total)}<span>${n} 条</span></div>`;
  class Years extends Page {
    terms=['时间切片','时序网络'];
    tabs=['分布','缺省','切片','原行','路径'];
    initial={mat:excerpt,width:'10',at:'',pa:'甲',pb:'丁'};
    update(k,v){
      const s=this.s;
      if(k==='mat')Object.assign(s,{miss:null,suspect:null,raw:0,rec:0});
      if(['mat','width','miss','suspect'].includes(k))s.at='';
      if(k==='lookup'){if(v==='')return;s.rec=v;s.part=0;this.s.tab=3;return this.save();}
      if(k==='rec')s.part=0;
      if(k==='resetTime'){Object.assign(s,{miss:null,suspect:null,at:''});return this.save();}
      super.update(k,v);
    }
    view(tab){
      const s=this.s;
      if(tab==='路径'){
        const m=W.Mat.get('toy-temporal');if(!m)return line('等待公开材料。');
        const ids=m.nodes.map(x=>[x.id,x.label]),path=route(m.edges,s.pa,s.pb);
        return box(cap('教学构造 · 双向往来，严格按年递增')+head('甲 — 乙 — 丙 — 丁')+
          [...m.edges].sort((a,b)=>a.time-b.time).map(x=>line(`${x.time}　${e(x.s)} ↔ ${e(x.t)}`)).join(''),
          strip(select('pa','从',ids,s.pa),select('pb','到',ids,s.pb))+
          lead(!path?'静态相连，消息却传不到':path.length?'可以依次传到':'起点与终点相同')+
          (path||[]).map(x=>line(`${x.time}　${e(x.a)} → ${e(x.b)}`)).join('')+
          line(s.pa==='甲'&&s.pb==='丁'?'甲到乙要等到 1060 年。再到丙已是 1070 年，错过了 1065 年丙与丁的往来。':'换一对起点和终点，看看同一批往来允许哪些次序。'));
      }
      const list=W.Mat.list('network'),top=choose(list,s.mat,'network');
      const m=list.find(x=>x.id===s.mat);
      if(!m)return top+line('材料未载入。请导入课堂包或改用公开节录。');
      const {all,dated,slices,vals,miss,sus,w}=years(m,s);
      const names=new Map(m.nodes.map(x=>[String(x.id),x.label]));
      const flags=dated.filter(x=>x.flag),wang=[excerpt,full].includes(m.id);
      const context=cap(`${m.id===excerpt?'练习三 · 公开节录':m.id===full?'CBDB 1845 · 课堂全表':'所选边表'} · ${all.length} 条`);
      const tally=lead(`可入片 ${dated.length} 条，排除 ${all.length-dated.length} 条`);
      if(!all.length)return top+line('边表为空。');
      if(tab==='分布'){
        const j=idx(s.raw,Math.ceil(vals.length/5));
        return top+box(context+head('年份栏写了什么？')+line('先按原值计数。柱长以最多的一组为准。')+
          (wang?line('1085 恰是王珪卒年。0 和 −1 的编码含义仍待核。'):'')+btn('tab',1,'试声明缺省值'),
          vals.slice(j*5,j*5+5).map(([a,n])=>bar(a||'空',n,vals[0][1])).join('')+turn('raw',j,Math.ceil(vals.length/5),'组'));
      }
      if(tab==='缺省')return top+box(context+field('miss','缺省值',miss)+field('suspect','可疑值',sus)+
        row(btn('miss','','清空缺省'),act('resetTime','恢复声明'))+line('逗号分隔。缺省值、空栏和非整数年不入片，可疑值只标记。'),
        tally+band(dated.length,all.length)+head(`其中可疑 ${flags.length} 条`)+
        line(`另看其余 ${dated.length-flags.length} 条。只改变纳入条件，原表保留。`)+
        (wang?line(`入片记录中早于王珪出生（1019）的有 ${dated.filter(x=>x.y<1019).length} 条。`):'')+btn('tab',2,'按年切片'));
      if(tab==='原行'){
        const j=idx(s.rec,all.length),{edge:x,r,y,flag}=all[j];
        return top+box(context+pick('rec','表内行',all.map(({edge:a,r},i)=>`${i+1} · ${r||'空'} · ${names.get(String(a.t))||a.t}`),j)+
          lead(`原值 ${e(r||'空')} · ${y===null?'已排除':flag?'可疑，入片':'入片'}`)+turn('rec',j,all.length,'行'),
          cap(x.row?'来源表第 '+e(x.row)+' 行':'所选表第 '+(j+1)+' 条')+
          head(e([names.get(String(x.s))||x.s,x.type,names.get(String(x.t))||x.t].filter(Boolean).join(' · ')))+
          fragment(s,'part',x.ref,54)+(wang&&y===1011?line('韓國華卒于 1011 年。该栏可能记死者卒年，不能据此判为王珪撰文之年。'):'')+btn('tab',2,'返回切片'));
      }
      const cur=slices.find(([a])=>String(a)===String(s.at))||slices[0];
      const width=group('width',[[5,'5 年'],[10,'10 年'],[20,'20 年']],w);
      if(!cur)return top+box(context+width,head('没有可入片的记录')+btn('tab',1,'检查缺省值'));
      const [a,rs]=cur,flagsN=rs.filter(x=>x.flag).length;
      return top+box(width+select('at','窗口',slices.map(([b,l])=>[b,`${b}–${b+w-1} · ${l.length} 条`]),a)+
        line('从宽度的整数倍开始。只列有记录的窗口。')+cap('柱长以全部可入片记录为准')+band(rs.length,dated.length),
        context+lead(`${a}–${a+w-1} 年　${rs.length} / ${dated.length} 条`)+head(`其中可疑 ${flagsN} 条`)+
        select('lookup','回读', [['','选择一行'],...rs.map(x=>[x.i,`第 ${x.i+1} 行 · ${x.r} · ${names.get(String(x.edge.t))||x.edge.t}`])],'')+
        line(flagsN?'把可疑值另列后，高峰还在吗？':'回查该年所指的事件。'));
    }
  }
  register('years-lab',Years);

  // D21 只按年换算。以表内下一次改元作宽松上限，改元当年可并存。
  function era(s){
    const str=String(s||'').trim(),r=G.convertEra(str);
    if(!r||!str.startsWith(r.era)||!r.n||r.over)return null;
    const token=str.slice(r.era.length).match(/^(\d{1,3}|元|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])年/);
    if(!token)return null;
    const table=(r.kind==='宋'?pub().eras_song:pub().eras_jp)?.eras||[];
    const next=table.find(([name,y])=>name!==r.era&&y>r.start);
    // 末项只有元年可从起年直接读出。其余年数须有下一次改元或课堂包的年限作依据。
    const local=r.kind==='日'&&extra().jbdb_nengo?.find(x=>x.cNengoName===r.era);
    const max=Number(local?.cMaxYears);
    if(Number.isInteger(max)&&max>0){
      if(r.n>max)return null;
    }else if(next?r.ad>next[1]:r.n!==1)return null;
    return r;
  }
  const song=()=>W.Mat.text('songshi_w7')?.text||'';
  function compare(a,b,ignoreP,ignoreV){
    const clean=v=>Array.from(ignoreP?v.replace(G.PUNCT,''):v);
    const x=clean(a),y=clean(b);
    if(!x.length||!y.length)return {error:'请为甲乙两栏各选一段有正文的文字。'};
    if(x.length*y.length>6000000||Math.max(x.length,y.length)>10000)return {error:'两段过长。请截取相应段落再比较。'};
    const canon=t=>G.VMAP.get(t)||t;
    let vs=0,other=0;
    const d=G.diffChars(x,y).map(([t,u,v])=>{
      if(t==='~'&&ignoreV&&canon(u)===canon(v)){vs++;t='v';}
      else if(t!=='=')other++;
      return [t,u,v];
    });
    return {d,vs,other};
  }
  const defaults={dx:0,dy:0,sc:1,rot:0,aligned:''};
  class Diff extends Page {
    tabs=['两版','差分','对齐','文字','纪年'];
    terms=['细读'];
    initial={pair:'0',half:'L',th:60,...defaults,mode:'side',A:'sampleA',B:'sampleB',ignP:true,ignV:true,era:'熙寧三年'};
    setup(){
      super.setup();
      this.addEventListener('keydown',ev=>{
        if(ev.target.dataset.field==='era'&&ev.key==='Enter'&&!ev.isComposing){
          ev.preventDefault();ev.stopPropagation();this.update('era',ev.target.value);
        }
      });
    }
    update(k,v){
      if(k==='apply'){
        this.querySelectorAll('textarea[data-field]').forEach(t=>this.s[t.dataset.field]=t.value);
        this.s.part=0;return this.save();
      }
      if(['pair','half'].includes(k))Object.assign(this.s,defaults);
      if(['dx','dy','sc','rot','th'].includes(k)){
        const [lo,hi]={dx:[-300,300],dy:[-300,300],sc:[.5,1.5],rot:[-15,15],th:[20,160]}[k];
        v=Math.max(lo,Math.min(hi,Number(v)||defaults[k]||0));
      }
      if(k==='align'||k==='reset'){
        Object.assign(this.s,defaults);
        this.auto=k==='align';
        return this.save();
      }
      if(['A','B','paste','second','ignP','ignV'].includes(k))this.s.part=0;
      super.update(k,v);
    }
    render(){
      clearInterval(this.timer);super.render();
      if(this.querySelector('[data-diff]')){this.drawDiff(this.auto);this.auto=false;}
      const blink=this.querySelector('.a-flip');
      if(blink&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        this.timer=setInterval(()=>{if(blink.isConnected&&blink.closest('.current'))blink.classList.toggle('alt');},1200);
    }
    text(){
      const s=this.s,K=extra().kanripo_wanggui?.witnesses;
      const opts=[['sampleA','构造甲'],['sampleB','构造乙'],['songshi_w7','王珪传选段'],...(K?[['WYG','Kanripo WYG'],['master','Kanripo master']]:[]),['paste','自填一'],['second','自填二']];
      const get=k=>({sampleA:'吳郡歲末，記其事。',sampleB:'呉郡歲末記此事。',songshi_w7:song(),paste:s.paste,second:s.second})[k]||K?.[k]?.text||'';
      const src=strip(select('A','甲',opts,s.A),select('B','乙',opts,s.B));
      const edit=['paste','second'].filter(k=>[s.A,s.B].includes(k)).map(k=>`<textarea rows="1" data-write data-field="${k}" aria-label="${k==='paste'?'自填一':'自填二'}" placeholder="粘贴后点比较">${e(s[k]||'')}</textarea>`).join('');
      const controls=src+edit+`<div class="o-row">${edit?btn('apply','','比较'):''}<label><input type="checkbox" data-field="ignP" ${s.ignP?'checked':''}> 忽略标点</label><label><input type="checkbox" data-field="ignV" ${s.ignV?'checked':''}> 异体另标</label></div>`;
      const {d,vs,other,error}=compare(get(s.A),get(s.B),s.ignP,s.ignV);
      const note=[s.A,s.B].some(x=>/^sample/.test(x))?'教学构造 · 只演示字形、标点与改字。':'按所选全文比较，省略、录入和版本差别须分辨。';
      if(error)return box(controls,head(error)+line('Kanripo 两本需另导入课堂包。'));
      const n=Math.ceil(d.length/28),j=idx(s.part,n);
      const print=c=>d.slice(j*28,j*28+28).map(r=>`<span class="${r[0]==='='?'':r[0]==='v'?'variant':'change'}">${e(r[c]||'□')}</span>`).join('');
      const diff=[...new Set(d.flatMap(([t],i)=>t==='='?[]:[Math.floor(i/28)]))];
      return box(controls+line(note)+line('Kanripo 两本仅随本机包提供。'),cap(`逐字对齐 · 异体 ${vs} 处，其他差异 ${other} 处`)+
        `<div class="a-read">甲　${print(1)}<br>乙　${print(2)}</div>`+line('青色为异体，朱色为其余差异，□ 表示空位。')+
        turn('part',j,n)+(n>1&&diff.length?btn('part',diff.find(i=>i>j)??diff[0],'下一处差异',null,'','diff'):''));
    }
    view(tab){
      const s=this.s,b=pub().bukan;
      if(tab==='文字')return this.text();
      if(tab==='纪年'){
        const r=era(s.era);
        const jp=extra().jbdb_nengo?.some(x=>x.cNengoName===r?.era);
        return box(field('era','纪年',s.era,'maxlength="30"')+group('era',['熙寧三年','嘉永四年','元豐官制行'].map(v=>[v,v]),s.era)+
          line('输入后按回车。示例还可试寛政九年。'),
          cap(jp?'JBDB · NengoCodes':'课件年号表 · 待核')+(r?lead(`公元 ${r.ad} 年`)+head(`${r.start} ＋ ${r.n} − 1 ＝ ${r.ad}`):
          lead('年数缺失、越界或年限不明，无法核定。'))+
          line('仅按改元年推算。年首、闰月与改元日另查 HuTime。时代的起讫也要注明据谁的界定。'));
      }
      if(!b)return line('正在读取公开页影。');
      const pr=b.pairs[+s.pair]||b.pairs[0];
      const top=group('pair',b.pairs.map((x,i)=>[i,x.han]),s.pair);
      const fig=(v,t)=>`<figure><img src="${e(v.img)}" alt="${e(v.label)}"><figcaption><a href="${e(v.iiif)}" target="_blank" rel="noopener noreferrer">${t} ↗</a>　${e(v.head)}</figcaption></figure>`;
      if(tab==='两版'){
        const mode=['blink','a','b'].includes(s.mode)?s.mode:'side';
        const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const a=fig(pr.a,'嘉永四年'),z=fig(pr.b,'嘉永五年');
        const panel=mode==='side'?box(a,z):mode==='blink'&&!reduced?`<div class="a-flip">${a}${z}</div>`:mode==='b'?z:a;
        return strip(top,group('mode',[['side','并排'],['a','甲'],['b','乙'],['blink','交替']],mode))+
          panel+line((mode==='blink'?'点甲或乙暂停。减少动态时手动换版。':'')+'当主名据 CODH 目次，■ 照录。点年次看原影。国文研藏《大成武鑑》 · CODH 武鑑全集 · CC BY-SA 4.0');
      }
      const half=group('half',[['L','左页'],['R','右页'],['all','整幅']],s.half);
      const canvas=`<div class="a-canvas"><canvas data-diff width="1200" height="800" aria-label="武鑑像素差分"></canvas><output aria-live="polite">正在计算…</output></div>`;
      const adjust=(k,t,step=1)=>field(k,t,s[k],`type="number" step="${step}"`);
      const controls=tab==='差分'?head(e(pr.a.head)+' → '+e(pr.b.head))+field('th','阈值 '+s.th,s.th,'type="range" min="20" max="160"')+
        line('两版灰度平滑后逐点相减，绝对差大于阈值的像素标红。纸色和错位也会留下红点。')+btn('tab',2,'调整位置'):
        strip(adjust('dx','横移'),adjust('dy','纵移'))+strip(adjust('sc','缩放',.005),adjust('rot','旋转',.05))+
        line('乙版相对甲版平移（像素）、缩放和旋转（度）。按所选区域近似配准，书页弯曲仍有误差。');
      return strip(top,half)+box(canvas,controls+row(act('align','自动对齐'),btn('reset','','复位')));
    }
  }
  for(const k of ['gray','align','drawDiff'])Diff.prototype[k]=G.Alignment.prototype[k];
  register('diff-lab',Diff);

  // D22 按引句在传文中的位置推定承前的年号，避免把模型的排序当前提。
  function chronology(rows,text){
    const table=pub().eras_song?.eras||[];
    return rows.map((r,i)=>{
      const q=String(r.quote??''),date=String(r.date_raw??'').trim();
      const pos=q.trim()?text.indexOf(q):-1,unique=pos>=0&&text.indexOf(q,pos+1)<0;
      const ym=r.year_ad==null||r.year_ad===''?null:number(r.year_ad);
      let c=pos>=0?era(q):null,prior=false;
      if(!c&&unique&&/^(?:元|[一二三四五六七八九十]{1,3})年/.test(q)){
        const prefix=text.slice(0,pos);
        const named=table.map(([n])=>[n,prefix.lastIndexOf(n)]).filter(x=>x[1]>=0).sort((a,b)=>b[1]-a[1])[0];
        if(named){c=era(named[0]+q);prior=!!c;}
      }
      const model=Number.isInteger(ym)?ym:null;
      return {q,date,pos,unique,c,prior,model,i,event:String(r.event??''),same:c&&model!=null?model===c.ad:null};
    });
  }
  class Chrono extends Page {
    tabs=['核年','原文','汇总','重跑'];
    terms=['时间序列分析'];
    initial={sel:'17',section:0};
    async generate(run){
      if(this.job||!run)return;
      const job=this.job=new AbortController();
      this.message='运行中，可随时取消。';this.render();
      try{
        const result=await window.W8Live.chatGeo([{role:'user',content:run.prompt}],job.signal);
        if(job!==this.job)return;
        const parsed=G.lenientJSON(result.text,'rows');
        if(!Array.isArray(parsed?.rows)||!parsed.rows.length||!parsed.rows.every(x=>x&&typeof x.quote==='string'))
          throw Error('回复缺少可读的年表或引句。');
        this.live={parsed,date:new Date().toLocaleString(),via:result.via,seconds:result.seconds,raw:result.text};
        this.s.sel='0';this.s.section=0;this.s.raw=0;this.s.part=0;this.s.context=null;
        this.message='已取得现场结果。刷新后回到原回放。';
      }catch{
        if(job===this.job)this.message='模型载入、推理或解析失败。保留原记录，可继续核读。';
      }finally{
        if(job===this.job){this.job=null;this.render();}
      }
    }
    update(k,v){
      if(k==='generate')return this.generate(pub().runs?.['chrono_qwen3-4b']);
      if(k==='stop'){this.job?.abort();this.job=null;this.message='已取消。当前记录保留。';return this.render();}
      if(k==='saved'){this.live=null;this.message='已回到保存的记录。';this.s.sel='17';this.s.section=0;this.s.part=0;this.s.context=null;return this.save();}
      if(k==='section')this.s.part=0;
      if(k==='sel'){this.s.section=this.s.part=0;this.s.context=null;}
      if(k==='locate'){this.s.tab=1;this.s.context=null;return this.save();}
      super.update(k,v);
    }
    view(tab){
      const s=this.s,run=pub().runs?.['chrono_qwen3-4b'],text=song();
      if(!run||!text)return line('等待公开回放及传文。');
      const live=this.live,parsed=(live||run).parsed;
      const rows=chronology(parsed.rows,text),j=idx(s.sel,rows.length),x=rows[j];
      const source=live?'现场 · '+e(live.via):'回放 · Qwen3-4B-Instruct-2507';
      const top=strip(pick('sel','行',rows.map(r=>`${r.i+1} · ${r.q.slice(0,11)||'未附引句'}`),j),turn('sel',j,rows.length,'行'));
      const located=x.pos>=0,at=Array.from(text.slice(0,x.pos)).length;
      if(tab==='重跑')return box(cap('仅发送公开传文及原提示')+head(e(window.W8Live?.engineLabel()||'生成模块未载入'))+
        line('浏览器使用 Qwen3-0.6B，首次约 0.6 GB。若选 API，按顶栏配置发送。现场结果只在本页临时保留。')+
        row(this.job?act('stop','取消运行'):window.W8Live?act('generate','现场重跑'):'',live&&!this.job?btn('saved','','回到回放'):'')+
        line(e(this.message||'可直接核读保存的 18 行。')),
        cap(source)+line(live?e(live.date)+' · '+e(live.seconds)+' 秒':'2026-11-03 · llama.cpp · Q4_K_M · 920.5 秒')+
        (live?fragment(s,'raw',live.raw,58):fragment(s,'prompt',run.prompt,66)));
      if(tab==='汇总')return box(cap(source)+head(`共 ${rows.length} 行${parsed.truncated?' · 输出截断':''}`)+
        bar('引句未见',rows.filter(r=>r.pos<0).length,rows.length)+bar('年份不合',rows.filter(r=>r.same===false).length,rows.length)+
        bar('无法比年',rows.filter(r=>r.same===null).length,rows.length)+line('引句逐字查找。缺可核年数或缺模型年份，均不判一致。'),
        lead(live?'逐行回原文核对':'第 18 行之后，传文仍有记载')+line(live?'本次输出只与公开选段比对。':'原跑次达到输出上限，未排到后文“八年，帝有疾”。')+
        line('事件年表与定期观测的数值序列要分开。做时间序列分析前，先核缺期与统计口径。粮价练习暂缓。'));
      if(tab==='原文'){
        const start=located?Math.max(0,at-22):0;
        const chunks=[...split(Array.from(text).slice(0,start).join(''),72),...split(Array.from(text).slice(start).join(''),72)];
        const target=Math.ceil(start/72),i=idx(s.context??target,chunks.length);
        const from=i<target?i*72:start+(i-target)*72;
        const out=Array.from(chunks[i]).map((ch,h)=>located&&from+h>=at&&from+h<at+Array.from(x.q).length?`<mark>${e(ch)}</mark>`:e(ch)).join('');
        return top+box(cap('《宋史》卷三一二 · 王珪传')+line('维基文库 · 第七周选段，按字符计，含标点、换行。')+
          head(located?'引句起于第 '+(at+1)+' 字符':'引句未逐字命中')+btn('context',target,'回到定位处'),
          `<p class="i-text">${out}</p>`+turn('context',i,chunks.length)+btn('tab',0,'回核年'));
      }
      const judgment=x.same===null?'暂不判定':x.same?'与模型相合':'与模型不合';
      const details=x.c?`${e(x.c.era)}${x.c.n}年${x.prior?'（承前推读）':''} · ${x.c.start} ＋ ${x.c.n} − 1 ＝ ${x.c.ad}`:
        !located?'未找到原句，不能据此核年。':x.q.startsWith('元豐官制行')?'元豐元年是 1078 年。“元豐官制行”没有写第几年。':'引句开头未见可直接换算的纪年。';
      return top+box(cap(source)+group('section',[[0,'引句'],[1,'事件'],[2,'纪年栏']],s.section)+
        fragment(s,'part',[x.q,x.event,x.date][s.section],58)+
        act('locate',located?x.unique?'查传文':'多处命中 · 看首处':'手查传文'),
        cap('模型公元年　'+(x.model??'未填'))+lead(judgment)+head(details)+line('课件年号表仅换算到年，仍须对照原书。'));
    }
  }
  register('chrono-lab',Chrono);
  window.W8Atlas={places,displacement,scatter,demo,csv,pointData,leaflet,years,route,compare,era,chronology};
})();
