/* 第八周 D18 · 候选，未经教师确认。沿用公开包、D16 参照、地图与讲者页。 */
(() => {
  'use strict';
  const {esc,store,pageLink}=window.Deck, W=window.W8;
  const id='geo_qwen3-4b', key='w8/D18/pilot1', rad=Math.PI/180;
  const fix=(x,n=2)=>Number.isFinite(x)?x.toFixed(n):'—';
  const pad=n=>String(n).padStart(2,'0');
  const number=v=>typeof v==='number'||(typeof v==='string'&&v.trim())?Number(v):NaN;
  const valid=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lng)<=180&&Math.abs(p.lat)<=90&&!!(p.lat||p.lng);
  const coord=p=>valid(p)?esc(p.lng)+'，'+esc(p.lat):'无有效坐标';
  const str=v=>typeof v==='string'?v.trim():'';
  // 只在本页构造。与 D16 的查询缓存、选择和材料包分开。
  function samples(items){
    return [['成都','TEST-A',104.08,30.77],['揚州','TEST-B',118.79,32.66]].map(([name,sys_id,lng,lat])=>
      ({item:items.find(x=>x.name===name),name,sys_id,lng,lat,example:true}));
  }
  function docs(pub){
    return [['songshi_w7','《宋史》卷三一二 · 王珪传'],['practice2','王珪《華陽集》卷五十一 · 李氏墓志']].map(([k,title])=>
      ({...pub.texts?.[k],k,title,text:pub.texts?.[k]?.text||''}));
  }
  const fold=c=>c==='吴'?'吳':c==='庆'?'慶':c;
  function normalized(s){
    const map=[];let flat='';
    for(let j=0;j<s.length;j++){
      if(/[，。、；：「」『』（）\s…]/.test(s[j]))continue;
      map.push(j);flat+=fold(s[j]);
    }
    return {map,flat};
  }
  // 按选段分别查找，保留原字形与偏移。引句找不到时，单字命中只能给出查找线索。
  function locate(name,quote,source){
    const find=q=>{
      if(!q)return null;
      for(const d of source){
        const a=d.text.indexOf(q);
        if(a>=0)return {d,a,b:a+q.length,exact:true};
      }
      const needle=normalized(q).flat;
      if(needle)for(const d of source){
        const {flat,map}=normalized(d.text), i=flat.indexOf(needle);
        if(i>=0)return {d,a:map[i],b:map[i+needle.length-1]+1,exact:false};
      }
      return null;
    };
    const match=find(quote), term=find(name);
    const where=match||term;
    if(!where)return {quoteOk:false,nameOk:false};
    const {d,a,b}=where, left=d.text.slice(0,a), span=d.text.slice(a,b);
    const para=left.split('\n').length, pos=Array.from(left.split('\n').at(-1)).length+1;
    const n=Array.from(name,fold).join(''), j=n?Array.from(span,fold).join('').indexOf(n):-1;
    const label=span.slice(j,j+n.length);
    const mark=j<0?esc(span):esc(span.slice(0,j))+'<mark>'+esc(label)+'</mark>'+esc(span.slice(j+n.length));
    return {d,a,b,para,pos,span,mark,nameOk:!!term?.exact,quoteOk:!!match,quoteExact:!!match?.exact,
      here:j>=0, spelling:j>=0?label:'',where:'选段第 '+para+' 段 · 第 '+pos+' 字起'};
  }
  function pair(p,refs){
    const r=refs.find(x=>p.name===x.item.name)||refs.find(x=>x.item.q.includes(p.name))||refs.find(x=>p.name.includes(x.item.name));
    return r&&valid(r)?r:null;
  }
  function rows(data,source,refs,hav){
    return data.map((v,i)=>{
      const name=str(v?.name),quote=str(v?.quote);
      const point={lng:number(v?.lng),lat:number(v?.lat)};
      const r=pair({name},refs);
      const dist=r&&valid(point)?hav([point.lng,point.lat],[r.lng,r.lat]):null;
      const radius=number(v?.radius_km);
      return {...point,i,name,quote,r,dist,radius:radius>=0&&Number.isFinite(radius)?radius:null,
        loc:locate(name,quote,source),kind:str(v?.kind),modern:str(v?.modern)||str(v?.today)};
    });
  }
  const state=(p,t)=>{
    if(!valid(p))return '坐标无效';
    if(!p.r)return '无参照';
    if(t===null)return '缺半径';
    return p.dist<=t?'计入':'超出';
  };
  function count(list,t){
    let hits=0,total=0;
    for(const p of list){
      const s=state(p,t==='self'?p.radius:t);
      if(s==='计入')hits++;
      if(s==='计入'||s==='超出')total++;
    }
    return {hits,total,label:total?hits+' / '+total:'无法计分'};
  }
  const quoteStatus=p=>!p.loc.quoteOk?'引句未找到':p.loc.quoteExact?'引句逐字相合':'引句归一后相合';
  const termStatus=p=>!p.loc.here?'引句与地名须分查':p.loc.spelling===p.name?'地名逐字相合':'原文作“'+esc(p.loc.spelling)+'”';
  function ask(p){
    if(!valid(p))return '坐标缺失或无效。这一行留在表中，不上图，也不计分。';
    if(!p.loc.d)return '两段原文都未找到这行引句和地名，请先查抽取记录。';
    if(!p.loc.quoteOk)return '只按地名找到了线索。模型所引“'+esc(p.quote||'未给引句')+'”能逐字对上吗？';
    if(/^(延安|岐)/.test(p.name))return '这里的“'+esc(p.name)+'”是封号。能凭这一句把它列入王珪的行程吗？';
    if(p.name==='成都華陽')return '“成都華陽”说的是籍贯。只按“成都”两字配点，丢掉了什么？';
    if(p.name==='揚州')return '“通判揚州”交代了王珪的任职。能据此定出他当时所在的坐标吗？';
    if(p.name==='魏')return 'D16 初选“大名”的依据仍待核。应先辨明传文所指的年代和地名。';
    if(p.name==='吳郡')return '回到墓志看看，模型所列地名与所引原句的“吴”字写法相同吗？';
    return '这句话说的是谁？地名在这里指一处治所、一片区域，还是别的意思？';
  }
  function position(p,scale){
    const d=(p.r.lng-p.lng)*rad,a=p.lat*rad,b=p.r.lat*rad;
    const brg=Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d));
    return [260+p.dist*scale*Math.sin(brg),150-p.dist*scale*Math.cos(brg)];
  }
  // 以模型点为中心，按大圆距离和初始方位作局部方位等距图。换容限不移动点位。
  function diagram(p,t){
    if(!valid(p))return '<p class="g-empty">本行没有可画的模型点。<br>请查地点表中的原始坐标。</p>';
    const max=Math.max(100,p.dist||0), scale=129/max;
    const [x,y]=p.r?position(p,scale):[0,0], up=y<142, right=x>=260;
    const nice=10**Math.floor(Math.log10(max/2)), unit=[5,2,1].find(k=>k*nice<=max/2)*nice;
    const dx=right?15:-15,anc=right?'start':'end';
    return `<svg class="g-svg" viewBox="0 0 520 300" role="img" aria-label="${esc(p.name)}，以模型点为圆心。${p.r?'参照相距 '+fix(p.dist)+' 公里。':'没有参照。'}${t!=null?'容限 '+t+' 公里。':''}">
      <defs><pattern id="grid18" width="40" height="40" x="20" y="30" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#bac9d9" stroke-width=".85"/></pattern></defs>
      <rect width="520" height="300" fill="url(#grid18)"/>
      <path d="M0 150H520M260 0V300" stroke="#a3b6c9" stroke-dasharray="3 5"/>
      ${t==null?'':`<circle cx="260" cy="150" r="${Math.min(500,t*scale)}" fill="#446ebd" fill-opacity=".12" stroke="#305fa9" stroke-width="2" stroke-dasharray="6 4"/>`}
      <text x="18" y="27" fill="#254780">${t==null?'缺自报半径':(t*scale>149?'圈超出图幅 · ':'半径 ')+t+' 公里'}</text>
      <path d="M480 42V14l-6 12 6-3 6 3-6-12" stroke="#365578" fill="#365578"/><text x="491" y="31" fill="#365578">北</text>
      <path d="M18 273v6h${unit*scale}v-6" fill="none" stroke="#365578" stroke-width="2"/><text x="18" y="266" fill="#365578">${unit} 公里</text>
      ${p.r?`<path d="M260 150L${x} ${y}" stroke="#253d57" stroke-width="2.6"/>
      <path d="M${x} ${y-10}l10 10-10 10-10-10Z" fill="#184687" stroke="white" stroke-width="2"/>
      <text x="${x+dx}" y="${y+(up?4:7)}" text-anchor="${anc}" fill="#103f7a">${p.r.example?esc(p.r.sys_id):'参照点'}</text>`:''}
      <circle cx="260" cy="150" r="${p.r&&p.dist*scale<17?5:8}" fill="#b44714" stroke="#fff" stroke-width="2"/>
      <text x="${260-dx}" y="${up?170:135}" text-anchor="${right?'end':'start'}" fill="#923709">模型点</text></svg>`;
  }
  function component({Lab,hav,mapSvg,TDT,gazetteerRef,items,lenientJSON,ensureTG}){
    return class extends Lab {
      get key(){return key;}
      defaults(){return {sel:2,mode:'fixed',tol:50,ref:'example'};}
      init(){
        this.setAttribute('data-onshow','');
        this.addEventListener('input',e=>{
          if(e.target.name!=='limit18')return;
          this.s.tol=Number(e.target.value);this.refresh();store.set(key,this.s);
        });
        this.addEventListener('change',e=>{
          const el=e.target;
          if(el.name==='place18')this.select(Number(el.value));
          if(el.name==='refs18'){this.s.ref=el.value;this.save();}
          if(el.name==='rule18'){this.s.mode=el.value;this.save();}
        });
        this.addEventListener('click',e=>{
          const b=e.target.closest('button,[data-pt]');
          if(!b)return;
          const {open,close,pick,pt,limit,run}=b.dataset;
          if(open)this.open(open);
          if(close)this.box.close();
          if(pick!=null||pt){
            if(this.box.open)this.box.close();
            this.select(Number(pick??pt.slice(1)));
            this.querySelector('[name=place18]').focus();
          }
          if(limit){this.s.tol=Number(limit);this.querySelector('[name=limit18]').value=limit;this.refresh();store.set(key,this.s);}
          if(run==='new')this.rerun();
          if(run==='cancel')this.controller?.abort();
          if(run==='back'){this.live=null;this.error='';this.s.sel=2;this.save();}
        });
        this.addEventListener('keydown',e=>{
          if(e.target.matches('[data-pt]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
        });
        this.addEventListener('error',e=>{
          if(e.target.closest?.('.g-basemap')&&this.box?.open){
            const holder=this.box.querySelector('.g-basemap');
            if(holder)holder.outerHTML='<p class="g-warn">天地图未能载入，已回到下表。请按行号查坐标。</p>';
          }
        },true);
      }
      onShow(){if(!this.box?.open)this.render();}
      select(i){this.s.sel=i;this.save();}
      render(){
        const pub=W.Pack.pub(),run=pub?.runs?.[id];
        if(!run?.parsed?.places?.length){this.innerHTML='<p>尚未取得公开抽取记录，不能计分。请检查第八周公开包。</p>';return;}
        if(this.box?.open){this.deferred=true;return;}
        this.run=run;
        const focus=this.contains(document.activeElement)?document.activeElement:null;
        const name=focus?.name;
        this.docs=docs(pub);
        const example=this.s.ref!=='d16';
        const st=store.get('w8/D16',{}),yr=st.yr??'1050';
        let refs=example?samples(items):Object.values(gazetteerRef()).filter(r=>!st.notPlace?.[r.item.name] && !/^TEST-/.test(r.sys_id));
        if(!example&&!refs.length&&this.queried!==yr){
          this.queried=yr;
          ensureTG(yr).then(ok=>{if(ok&&this.s.ref==='d16')this.render();});
        }
        this.list=rows((this.live||run).parsed.places,this.docs,refs,hav);
        const list=this.list,p=list[this.s.sel]||list[0];
        this.p=p; this.year=yr;
        const self=this.s.mode==='self';
        const model=this.live?'本次抽取 · '+this.live.via:'预存抽取 · Qwen3-4B';
        const detail=p.loc;
        const src=detail.d?esc(detail.d.title)+'　'+detail.where:'两篇选段均未定位';
        this.innerHTML=`<div class="g-tools">
          <label>地点 <select name="place18">${list.map(x=>`<option value="${x.i}" ${p===x?'selected':''}>${pad(x.i+1)}　${esc(x.name||'未命名')}</option>`).join('')}</select></label>
          <label>参照 <select name="refs18"><option value="example">教学构造 · 两点</option><option value="d16" ${!example?'selected':''}>D16 · CHGIS</option></select></label>
          <span class="g-kind">${esc(model)} · ${list.length} 条${this.live?.parsed.truncated?'（截断）':''}</span>
          <button name="map18" data-open="map">地点表与地图</button>${this.controller?'<button name="run18" data-run="cancel">停止本次抽取</button>':'<button name="run18" data-open="run">抽取记录</button>'}${this.live||this.error?'<span class="g-warn">'+(this.live?'现场抽取':'')+esc(this.error)+'</span>':''}
        </div>
        <div class="g-main">
          <section class="g-source">
            <div class="g-between"><span class="g-muted">${src}</span><button name="source18" data-open="source">回原文</button></div>
            <h2>${detail.d?(detail.quoteOk?'':'查字线索　')+detail.mark:'未定位原句'}</h2>
            <p class="g-info">${quoteStatus(p)}　·　${termStatus(p)}${!detail.quoteOk?'　模型引作“'+esc(p.quote)+'”':''}</p>
            <div class="g-local">
              <div class="g-between"><h3>${esc(p.name||'未命名')} <small>经度，纬度</small></h3><button data-open="how" name="how18">怎样计分</button></div>
              <div class="g-points"><span class="g-model">● 模型点</span><b>${coord(p)}</b><span>${esc(p.kind)} · 自报 ${p.radius??'—'} 公里</span></div>
              <div class="g-points"><span class="g-ref">◆ 参照点</span><b>${p.r?coord(p.r):'无参照'}</b><span>${p.r?esc(p.r.name)+' · '+esc(p.r.sys_id)+(p.r.example?'':' '+esc(p.r.years||'')):example?'只为成都、揚州设点':'请核 D16 选择'}</span></div>
              <p class="g-info">${example?'TEST-A、TEST-B 均为教学构造，只改了预存点的纬度。':pageLink('D16','到 D16 核对')+'　'+(yr?esc(yr)+' 年':'不限年份')+' · 按已选或初选记录，排除勾选为非地点的行。'}</p>
              ${p.r&&p.name!==p.r.item.name?'<p class="g-warn">按名称配到“'+esc(p.r.item.name)+'”，所指范围须另核。</p>':''}
            </div>
            <p class="g-question">${ask(p)}</p>
          </section>
          <section class="g-right">
            <div class="g-between"><h3>${esc(p.name||'未命名')} · 两点距离</h3><strong>${p.dist!=null?'相距 '+fix(p.dist)+' 公里':'—'}</strong></div>
            <div class="g-plot"></div>
            <div class="g-between g-muted"><span>以模型点为圆心 · 上北下南</span><span>${TDT().tk?'底图见地点表':'无底图，坐标见表'}</span></div>
          </section>
        </div>
        <div class="g-result">
          <div class="g-settings"><label><select name="rule18" aria-label="计分方式"><option value="fixed">固定容限</option><option value="self" ${self?'selected':''}>模型自报半径</option></select></label>
          <div class="g-dial">${self?'<span>逐行取值</span>':`<input name="limit18" aria-label="距离容限（公里）" type="range" min="5" max="500" step="5" value="${Number(this.s.tol)}">
          <button data-limit="50">50</button><button data-limit="100">100</button>`}<output></output></div></div>
          <div class="g-score" aria-live="polite"></div>
        </div>
        <dialog aria-labelledby="title18"></dialog>`;
        this.box=this.querySelector('dialog');
        this.refresh();
        if(name&&/^[a-z]+18$/.test(name))this.querySelector('[name="'+name+'"]')?.focus({preventScroll:true});
      }
      refresh(){
        const p=this.p,t=this.s.mode==='self'?p.radius:Number(this.s.tol), score=count(this.list,this.s.mode==='self'?'self':t);
        this.querySelector('.g-plot').innerHTML=diagram(p,t);
        this.querySelector('output').textContent=(t??'—')+' 公里';
        this.querySelectorAll('[data-limit]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.limit)===t));
        const s=state(p,t);
        this.querySelector('.g-score').innerHTML=`<div><b class="${s==='计入'?'g-hit':'g-warn'}">${esc(p.name)} · ${s}</b><p>${score.total?'容限内 / 可比行':'缺有效点对或半径'}</p></div><strong>${score.label}</strong>`;
      }
      source(){
        const p=this.p,m=p.loc;
        return `<p>抽取第 ${pad(p.i+1)} 行 · ${esc(p.name)}　模型引作“${esc(p.quote)}”</p>
          <p class="g-warn">${quoteStatus(p)} · ${termStatus(p)}。${m.quoteOk?'':'下方若有标记，只标同名线索。'}</p>`+
          this.docs.map(d=>{
            const active=d===m.d;
            const body=active?esc(d.text.slice(0,m.a))+'<strong class="g-anchor'+(m.span.length<=10?' g-short':'')+'">'+m.mark+'</strong>'+esc(d.text.slice(m.b)):esc(d.text);
            return `<details ${active?'open':''}><summary>${esc(d.title)} · ${d.k}</summary>
              <p class="g-muted">${esc(d.ref)}。 ${esc(d.license)}${active?'。'+m.where+'（标点占一位）':''}</p>
              <div class="g-text">${body}</div></details>`;
          }).join('');
      }
      map(){
        const p=this.p,td=TDT(),list=this.list,t=this.s.mode==='self'?null:Number(this.s.tol);
        const pts=list.filter(valid).map(x=>({id:'m'+x.i,label:x.name,lng:x.lng,lat:x.lat,color:'#a44012',size:x===p?8:5,ring:x===p}));
        for(const x of list)if(x.r)pts.push({id:'r'+x.i,label:x.r.name,lng:x.r.lng,lat:x.r.lat,color:'#174990',size:x===p?7:4});
        // 编号取自原行，不随筛选重排。坐标相叠时用下表逐行选取。
        const map=pts.length?mapSvg(pts,{key:'d18',w:640,h:296,labels:false,coast:false}).split('<p class="mapbar">')[0]:'';
        return `<p>${this.s.ref==='example'?'两个人工参照点仅供试算。':'D16 · '+(this.year?esc(this.year)+' 年':'不限年份')+'。地名库的点不能代表整个辖境。'}
          ${td.tk?'':'无天地图底图，已列出坐标。'} 点图中圆点或表中的地名，回到该行原句。</p>
          <div class="g-all">
            <div class="g-basemap">${map}${td.tk?'<p class="g-muted">© 天地图　'+esc(td.gs||'审图号待核')+'　'+esc(td.credit||'国家地理信息公共服务平台')+'</p>':''}</div>
            <div><h3>${pad(p.i+1)}　${esc(p.name)}</h3><p>${p.loc.d?p.loc.mark:'未定位原句'}</p>
              <p class="g-model">● 模型点　${coord(p)}</p><p class="g-ref">● 参照点　${p.r?coord(p.r):'无参照'}</p>
              <p>${p.r?esc(p.r.name)+' · '+esc(p.r.sys_id)+' '+esc(p.r.years||''):''}</p>
              <p class="g-muted">经度在前。圈出所选有效点，点位相叠时请查表。图上有 ${list.filter(valid).length} 行模型点。</p>
            </div>
          </div>
          <table class="g-table"><thead><tr><th>行号与地名</th><th>模型引句</th><th>模型点</th><th>参照点与编号</th><th>相距 / 公里</th></tr></thead>
          <tbody>${list.map(x=>`<tr ${p===x?'class="g-now"':''}><td><button data-pick="${x.i}">${pad(x.i+1)}　${esc(x.name||'未命名')}</button></td>
            <td>${esc(x.quote)}${x.loc.quoteExact&&x.loc.spelling===x.name?'':'<br><small class="g-warn">'+quoteStatus(x)+' · '+termStatus(x)+'</small>'}</td>
            <td>${valid(x)?coord(x):esc([x.lng,x.lat].map(n=>Number.isFinite(n)?n:'缺').join('，'))+'（无效）'}</td>
            <td>${x.r?coord(x.r)+'<br>'+esc(x.r.name)+' · '+esc(x.r.sys_id):'无参照'}</td>
            <td>${fix(x.dist)}　${state(x,t??x.radius)}</td></tr>`).join('')}</tbody></table>`;
      }
      how(){
        const p=this.p,missing=items.filter(it=>!this.list.some(x=>x.name.includes(it.name)||it.q.includes(x.name)));
        const ex=p.r&&valid(p)&&p.lng===p.r.lng;
        return `<p>模型点和参照点都有有效坐标，才算一行。球面距离小于或等于容限，便计入分子。用未舍入的公里数比较。选自报半径时，缺半径的行也要扣出分母。</p>
          <p class="g-em">${esc(p.name)}　${ex?'同经度，按纬差计算。6,371 × |'+p.lat+' − '+p.r.lat+'| × π / 180 ≈ '+fix(p.dist)+' 公里。':p.dist==null?'没有有效点对。':'球面距离约 '+fix(p.dist)+' 公里。'}
          ${p.r?'参照 '+esc(p.r.item.name)+'（'+esc(p.r.sys_id)+'）。':''}</p>
          <p>下表固定这批抽取和参照，只换容限。距离图按模型点到参照点的球面距离与起始方位绘制。</p>
          <div class="g-curve">${[5,10,20,50,100,200,500,'self'].map(t=>`<div>${t==='self'?'自报':t+' 公里'}<br><b>${count(this.list,t).label}</b></div>`).join('')}</div>
          <p>先按同名，再查 D16 的查询词，最后按包含关系取首项。“成都華陽”可能只配到“成都”。同名、年代和辖境仍要查证。D16 初选“魏”对应“大名”的说法存疑。</p>
          <p>D16 词表中未配到模型行的词有 ${missing.length?missing.map(it=>esc(it.name)).join('、'):'0 个'}。地名逐字找到 ${this.list.filter(x=>x.loc.nameOk).length} 条，引句去标点、空格并通校吴／吳与庆／慶后找到 ${this.list.filter(x=>x.loc.quoteOk).length} 条。两项分开核对。</p>
          <p>这里只算可比行里有几行落在圈内。封号也可能配到坐标，不能由此推定行程。讲义 4.3 所引 Chen 等（2025）用今人考证文字和人工标注，论文的 F1 与本页比例不能互换。</p>`;
      }
      record(){
        const run=this.run,vs=window.W8Live,live=this.live,p=this.p;
        return `<p class="g-em">${live?'现场抽取　'+esc(live.via)+' · '+esc(live.date)+' · '+esc(live.seconds)+' 秒。刷新后回到预存记录。':
          '预存抽取　'+esc(run.model.key)+' · '+esc(run.date.slice(0,10))+' · '+run.calls[0].seconds+' 秒。'}</p>
          <p>${esc(p.name)} · 模型所列今地　${esc(p.modern||'未给出')}。自报半径 ${p.radius??'—'} 公里。模型的判断仍要核对。</p>
          <p>预存编号 ${id} · ${esc(run.model.file)} · ${esc(run.model.runtime)}。现场仅重发这两篇公开选段和同一提示，不附参照点或教师材料。</p>
          <details><summary>提示词与所用选段</summary><pre>${esc(run.prompt)}</pre></details>
          <details><summary>本次显示的模型回复</summary><pre>${esc(live?live.raw:run.calls[0].text)}</pre></details>
          ${live?.parsed.truncated?'<p>回复不完整，仅显示已解析的完整对象。</p>':''}
          <p>顶栏“模型接入”可切换引擎。当前为 ${vs?esc(vs.engineLabel()):'不可用'}。浏览器内 Qwen3-0.6B 首次需约 0.6 GB，上限 1,024 词元。若选 API，将向所配服务发送上述公开提示，请求上限 2,048 词元。</p>
          <p role="status">${esc(this.error||'')}</p>
          <button data-run="new" ${!vs||this.controller?'disabled':''}>用模型现场再跑一次</button>
          ${live?'<button data-run="back">回到预存记录</button>':''}`;
      }
      open(type){
        const d=this.box,title={source:'回读原文',map:'地点表与地图',how:'怎样计分',run:'抽取记录'}[type];
        const renderers={source:this.source,map:this.map,run:this.record,how:this.how};
        const content=renderers[type].call(this);
        d.innerHTML=`<header><h3 id="title18">${title}</h3><button autofocus data-close="yes">返回本行</button></header><div class="g-body" tabindex="0">${content}</div>`;
        d.querySelectorAll('[data-pt]').forEach(g=>{
          const i=+g.dataset.pt.slice(1);g.setAttribute('role','button');g.setAttribute('tabindex','0');
          g.setAttribute('aria-label','第 '+(i+1)+' 行 '+this.list[i].name+(g.dataset.pt.startsWith('r')?'参照点':'模型点'));
        });
        d.onclose=()=>{if(this.deferred){this.deferred=false;this.render();}};
        d.showModal();
        const anchor=d.querySelector('.g-anchor');
        if(anchor)anchor.scrollIntoView({block:'center'});
      }
      async rerun(){
        if(this.controller)return;
        const c=this.controller=new AbortController();
        this.box.close();
        this.error='';
        this.render();
        const b=this.querySelector('[name=run18]');
        b.focus();
        try{
          const r=await window.W8Live.chatGeo([{role:'user',content:this.run.prompt}],c.signal);
          const parsed=lenientJSON(r.text,'places');
          if(!Array.isArray(parsed?.places)||!parsed.places.length||parsed.places.some(p=>!str(p?.name)))throw Error('回复缺少有效地名行');
          if(!c.signal.aborted)this.live={parsed,raw:r.text,via:r.via,date:new Date().toLocaleString(),seconds:r.seconds};
        }catch{this.error=c.signal.aborted?'已停止等待，沿用原记录。远程服务可能仍在运行。':'此次未取得可用抽取。请检查模型接入、网络或回复格式。仍用原记录。';}
        finally{
          this.controller=null;
          this.render();
          if(this.error&&this.closest('deck-slide')?.classList.contains('current')&&!this.box.open)this.querySelector('[name=run18]').focus();
        }
      }
    };
  }
  W.geo18={component,rows,count,locate,docs,samples,valid,state,position,diagram};
})();
