/* 第八周 D12 双网络 · 候选，未经教师确认。 */
(() => {
  'use strict';
  const {esc,store,register}=window.Deck, W=window.W8;
  const SHEN='wang2022-shenzong', SONG='cbdb-wanggui', KEY='w8/D12/pilot1';
  const first={left:SONG,right:SHEN,person:'1845'}, toy={left:'twonet-ego',right:'twonet-whole',person:'甲'};
  const comma=n=>n.toLocaleString('en-US');
  const option=(id,name,current)=>`<option value="${esc(id)}" ${current===id?'selected':''}>${esc(name)}</option>`;
  const isSong=m=>[SONG,SONG+'-excerpt'].includes(m?.id);
  const rank=(arr,i)=>1+arr.filter(v=>v>arr[i]).length;
  const cache=new WeakMap();
  let serial=0;
  function network(m){
    if(!m || m.kind!=='network' || !Array.isArray(m.edges)) return null;
    if(cache.has(m)) return cache.get(m);
    // 计数按不重复的邻人。保留节点表单列的人，排除无端点的行和自环。
    const g=W.graph(m,{directed:false,allNodes:true}), nb=W.adjacency(g,true).out;
    const deg=nb.map(set=>set.size), src=new Set(), ordered=new Set();
    const rows=[];
    m.edges.forEach((e,index)=>{
      if(e.s==null||e.t==null) return;
      const s=String(e.s), t=String(e.t);
      if(!s||!t||s===t) return;
      rows.push({...e,s,t,index:index+1}); src.add(s); ordered.add(JSON.stringify([s,t]));
    });
    const top=deg.findIndex(d=>d===g.edges.length);
    const center=g.edges.length && !deg.includes(0) && deg[top]===g.edges.length ? g.nodes[top].id : null;
    const item={g,m,rows,nb,deg,src,ordered:ordered.size,center,serial:++serial};
    cache.set(m,item);
    return item;
  }
  function measure(net,id) {
    const idx=net?.g.index.get(id);
    if(idx==null) return {net,id,state:net?'absent':'missing',degree:null,rows:[],neighbors:[]};
    const rows=net.rows.filter(e=>e.s===id||e.t===id);
    const neighbors=[...net.nb[idx]].map(i=>net.g.nodes[i].id);
    return {net,id,state:'present',idx,degree:neighbors.length,rank:rank(net.deg,idx),
      from:rows.filter(e=>e.s===id).length,to:rows.filter(e=>e.t===id).length,rows,neighbors};
  }
  function people(left,right){
    const chosen=[[],[],[]];
    for(const n of left?.g.nodes||[])chosen[right?.g.index.has(n.id)?0:1].push(n.id);
    for(const n of right?.g.nodes||[])if(!left?.g.index.has(n.id)) chosen[2].push(n.id);
    return chosen;
  }
  const label=(net,id)=>net?.g.nodes[net.g.index.get(id)]?.label;
  // 仅按课程已核的人物对应挂接另表。该表的序号不是 CBDB 号。
  const ids=new Map([['1845','65'],['1488','8'],['1762','61']]);
  function attributes(m){
    if(!m?.columns || !m?.rows)return [];
    return m.rows.map(r=>Object.fromEntries(m.columns.map((c,i)=>[c,r[i]])));
  }
  function comparison(view,attrs){
    if(view.net?.m.id!==SHEN || view.state!=='present' || !ids.has(view.id))return null;
    return attrs.find(r=>r.politician_id===ids.get(view.id) && r.name_pinyin===label(view.net,view.id)) || null;
  }
  W.twoNets={network,measure,people,attributes,comparison};
  function heading(m) {
    if(!m)return '未读到边表';
    if(m.id===SONG+'-excerpt')return 'CBDB · 王珪的社会关系（节录）';
    if(m.id===SONG)return 'CBDB · 王珪的社会关系（本机）';
    if(m.id===SHEN)return '王裕华 · 神宗朝官员及亲属';
    if(m.id===toy.left)return '教学构造 · 甲的文集';
    if(m.id===toy.right)return '教学构造 · 八人的亲属与仕宦';
    return m.title;
  }
  // 两张图同用圈标识所选编号。星形保留采集中心。大网只展开一跳，统计仍用全网。
  function diagram(v,name){
    const {net,id,neighbors}=v, {g,center}=net;
    const whole=!!center||g.nodes.length<=30;
    const hub=center||(whole?g.nodes[net.deg.indexOf(Math.max(...net.deg))].id:id);
    const ring=whole?g.nodes.map(n=>n.id).filter(n=>n!==hub):neighbors;
    const n=ring.length, pt=new Map();
    pt.set(hub,[300,144]);
    ring.forEach((key,i)=>{
      const a=2*Math.PI*i/n-Math.PI/2;
      pt.set(key,[300+195*Math.cos(a),144+105*Math.sin(a)]);
    });
    const parts=[[],[],[],[]];
    for(const e of g.edges) {
      const p=pt.get(e.s),q=pt.get(e.t);
      if(!p||!q)continue;
      const on=e.s===id||e.t===id;
      if(n>60 && !whole && !on)continue;
      parts[on?1:0].push(`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`);
    }
    const dot=(key,index)=>{
      const [x,y]=pt.get(key), focus=key===id, mid=key===hub;
      const text=String(name(key)), r=mid?12:focus?9:n>60?Math.max(.7,170/n):6;
      let dx=0,dy=0,anchor='middle';
      if(mid)dy=34;
      else if(Math.abs(x-300)<61)dy=y<144?-23:24;
      else {dx=x>300?16:-16; anchor=dx>0?'start':'end';}
      const room=mid?146:dx===0?132:Math.min(125,(dx>0?600-x:x)-21);
      const hasLabel=mid||focus||((n<=12||index%Math.ceil(n/10)===0 && index<=n-2) && (hub===id||Math.hypot(x-pt.get(id)[0],y-pt.get(id)[1])>90));
      const width=Math.min(room,Math.max(23,[...text].reduce((w,c)=>w+(/[ -~]/.test(c)?10:19),0)));
      const xs=x+dx-(anchor==='end'?width:anchor==='middle'?width/2:0);
      const lines=hasLabel?`<rect x="${xs-4}" y="${y+dy-12}" width="${width+8}" height="24" rx="4" class="tw-paper"/>
        <text x="${x+dx}" y="${y+dy+1}" text-anchor="${anchor}" dominant-baseline="central" textLength="${width}" lengthAdjust="spacingAndGlyphs">${esc(text)}</text>`:'';
      parts[focus?3:2].push(`<g class="tw-dot ${focus?'tw-focus':''}" data-person="${esc(key)}"><title>${esc(text)} · ${esc(key)}</title>
        <circle cx="${x}" cy="${y}" r="${Math.max(12,r)}" fill="transparent"/>
        ${focus?`<circle cx="${x}" cy="${y}" r="${r+5}" fill="#ffedcd" stroke="#b65019" stroke-width="2"/>`:''}
        <circle cx="${x}" cy="${y}" r="${r}" fill="${focus?'#ac4212':'#f9fbff'}" stroke="${focus?'#ac4212':'#365e98'}" stroke-width="${n>60&&!focus&&!mid ? .55 : 2}"/>${lines}</g>`);
    };
    ring.forEach(dot);dot(hub,-1);
    return `<svg class="tw-plot" viewBox="0 0 600 288" role="img" aria-label="${esc(name(id))}与 ${v.degree} 位邻人，${whole?'全图':'只画相邻者'}，可用上方人名框选择"><g stroke="#afbdca" stroke-width="1.5">${parts[0].join('')}</g><g stroke="#295eae" stroke-opacity="${n>60 ? .4:1}" stroke-width="${n>60 ? .62:2}">${parts[1].join('')}</g>${parts[2].join('')}${parts[3].join('')}</svg>`;
  }
  function scope(v){
    if(!v.net)return '缺材料';
    const {m,g,src,center}=v.net;
    if(isSong(m))return `只收王珪的往来 · ${m.edges.length} 行合为 ${g.edges.length} 条边`;
    if(m.id===SHEN)return `${src.size} 名官员的亲属网 · ${v.state!=='present'?'按编号查找':v.degree>60?'仅画本人连线':'所选人居中，只画近邻'}`;
    return `${center?'星形网络':g.nodes.length>30?'只展开相邻者':'全图'} · ${comma(m.edges.length)} 行，${comma(g.edges.length)} 条边`;
  }
  function detail(v,name){
    if(!v.net)return '请重选材料';
    if(v.state==='absent')return `编号 ${esc(v.id)} 未见于此图`;
    if(v.net.m.id===SHEN)return `官员列 ${v.from} 行 · 亲属列 ${v.to} 行`;
    if(v.net.center && v.id!==v.net.center && v.degree===1)return `只与${esc(name(v.net.center))}相连`;
    return `涉及${esc(name(v.id))}的记录共 ${comma(v.rows.length)} 行`;
  }
  const btn=(key,text)=>`<button data-open="${key}">${text}</button>`;
  function panel(side,v,name){
    const {net,state,id,degree}=v, present=state==='present';
    const count=net?`<span>全图 <b>${comma(net.g.nodes.length)}</b> 人</span>`:'';
    const missing=net?`本图未收录 ${esc(name(id))}，无法计算邻人数。`:'这份边表未载入，请换材料或复位。';
    return `<section class="tw-panel">
      <div class="tw-caption"><div><h2>${esc(heading(net?.m))}</h2><p>${scope(v)}</p></div>
        <div class="tw-count" aria-live="polite">${present?`<strong>${degree}</strong> 位邻人`:`<b>${net?'未收录':'缺材料'}</b>`}${count}</div></div>
      <div class="tw-stage">${present?diagram(v,name):`<p class="tw-absent">${missing}</p>`}</div>
      <div class="tw-line"><span>${detail(v,name)}</span>${present?btn(side+'-graph','放大图'):''}${net?btn(side+'-rows','查边表') : ''}</div>
    </section>`;
  }
  function interpret(left,right,name){
    const who=esc(name(left.id));
    if(!left.net || !right.net) return '材料未齐，请先核对两份边表。';
    if([left,right].some(v=>v.state==='absent'))return `${who}没有在两张图里同时出现。缺了这个编号，能把邻人数记作零吗？`;
    if(isSong(left.net.m) && right.net.m.id===SHEN){
      if(left.id==='1845')return '王珪在左图居中，右表却只在亲属一列出现。换成司馬光，左图的中心也换了吗？';
      return `左图只记${who}与王珪的关系。它能告诉我们${who}平日还与谁往来吗？`;
    }
    return `两张表各收了哪些关系？试各找一行，说说${who}为什么出现在表里。`;
  }
  function ledger(v){
    const {net,id,degree,rows}=v, {g,m,ordered}=net;
    const node=k=>`${esc(label(net,k))} <small>${esc(k)}</small>`;
    const shen=m.id===SHEN;
    const desc=shen?'官员在前，亲属在后。具体亲属类别待核。':isSong(m)?'按原表列序读，Y 指后一人。“被Y彈劾”中，后一人提出弹劾。':'按所选表的起点、终点读。';
    const summary=`<p>原表 ${comma(m.edges.length)} 行，排除缺端点和自环后 ${comma(net.rows.length)} 行。同向去重得 ${comma(ordered)} 对，再合并反向，得 ${comma(g.edges.length)} 条无向边。全图 ${comma(g.nodes.length)} 人，${W.components(g).count} 个连通分量。</p>`;
    if(v.state!=='present')return summary+`<p>两个端点和节点表中均未见编号 ${esc(id)}。无法给出此人的度。</p>`+W.card(m);
    return `<p class="tw-em">${node(id)}　${rows.length} 行涉及此人，计 ${degree} 位不同邻人。全图按度排第 ${v.rank}。</p>
      <p>${desc} “表行”把原表表头计作第 1 行。无原行号时仅列材料内的记录序号。</p>
      <ol class="tw-rows">${rows.map(e=>`<li>
        <b>${e.row!=null?'表行 '+esc(e.row):shen?'表行 '+(e.index+1):'记录 '+e.index}</b>
        <div><span>${node(e.s)}</span>　<strong>${esc(e.type||'未标类型')}</strong>　<span>${node(e.t)}</span>
        <p>${esc(e.ref||'未列出处')}${e.time_raw!=null?`　·　年份原值 ${esc(e.time_raw||'空')}`:''}</p></div></li>`).join('')}</ol>
      ${summary}<p>一对人只计一次，方向和行号留在上表。度排名按邻人数从多到少计算，同值并列。</p>${W.card(m)}`;
  }
  function attrTable(attrs,id){
    const sel=ids.get(id);
    const fmt=x=>x==null||x===''?'空':Number(x).toFixed(2);
    const rows=attrs.filter(r=>[...ids.values()].includes(r.politician_id));
    return `<p>王裕华复制数据，文件 5375344，Wang Anshi reform data_wk。${attrs.length} 人中变法立场为空者 ${attrs.filter(r=>r.support_continuous==='').length} 人。下表只摘三人。</p>
      <div class="tw-scroll"><table><thead><tr><th>表内序号</th><th>姓名与籍贯</th><th>变法立场</th><th>地方化程度</th><th>度（照录）</th></tr></thead>
      <tbody>${rows.map(r=>`<tr class="${sel===r.politician_id?'tw-current':''}"><td>${esc(r.politician_id)}</td><td>${esc(r.name_fanti)}（${esc(r.hometown_prefecture_name)}）</td><td>${esc(r.support_continuous||'空')}</td><td>${fmt(r.kinproximity)}</td><td>${esc(r.degree||'空')}</td></tr>`).join('')}</tbody></table></div>
      <p>表内序号用 politician_id，与两张图用的 CBDB 编号分开。末三栏依次为 support_continuous、kinproximity、degree，地方化程度取两位小数。三栏均未复算。</p>`;
  }
  function sourceSelect(net,side){
    const list=W.Mat.list('network');
    return `<label>${side==='left'?'左图':'右图'}材料 <select data-k="${side}">${!net?'<option selected disabled>未载入</option>':''}${list.map(m=>option(m.id,m.title,net?.m.id)).join('')}</select></label>${W.card(net?.m)}`;
  }
  function metrics(v,name) {
    const {net,id,idx,neighbors}=v, {g}=net;
    const small=g.nodes.length<=90;
    const subset=new Set([id,...neighbors]);
    const sub=small?g:W.graph({nodes:g.nodes.filter(n=>subset.has(n.id)),edges:net.rows.filter(e=>subset.has(e.s)&&subset.has(e.t))},{allNodes:true,directed:false});
    const center=small?net.center:id;
    const P=center?window.W8L.egoPos(sub,center,760,420):W.layout(sub,{w:760,h:420});
    const key='D12-'+net.serial+'-'+(small?'all':idx);
    const b=net.bet;
    const btw=b?`介数 ${b[idx].toFixed(2)}，排第 ${rank(b,idx)}`:`<button data-btw>算全图介数</button>`;
    return `<p>${esc(name(id))}在全图 ${comma(g.nodes.length)} 人中，度为 ${v.degree}，排第 ${v.rank}。${btw}</p>
      <p>${small?'此处画全图。':'此处只画所选人物与直接邻人，图内指标表也只按此局部计算。'}点节点查看图内指标，拖动调整位置。</p>
      ${W.drawGraph(sub,P,{key,w:760,h:420,labels:sub.nodes.length<=30?'all':'none',hi:new Set([id]),arrows:false})}
      <p>介数按无向简单图计算，每对人之间经过所选人物的最短路径数除以该对的最短路径总数，再对其余可达点对求和，未标准化。</p>`;
  }
  class TwoNetLab extends HTMLElement {
    connectedCallback(){
      this.setAttribute('data-needs-pack','');
      this.s={...first,...store.get(KEY,{})};
      this.packChanged=()=>this.render();
      this.addEventListener('change',e=>{
        const k=e.target.dataset.k;
        if(!k)return;
        this.s[k]=e.target.value;
        if(k==='person')this.save('person');
        else this.save('materials',k);
      });
      this.addEventListener('click',e=>{
        const b=e.target.closest('button,[data-person]');
        if(!b)return;
        const d=b.dataset;
        if(d.person!=null){this.s.person=d.person;this.save('person');}
        if(d.pair){this.s={...(d.pair===toy.left?toy:first)};this.showAttr=false;this.save('person');}
        if(d.open)this.open(d.open);
        if(d.close!=null)this.querySelector('dialog').close();
        if(d.compare!=null){this.showAttr=!this.showAttr;this.save('compare');}
        if(d.btw!=null){
          const v=this.views[this.pane.split('-')[0]];
          b.disabled=true;b.textContent='计算中…';
          setTimeout(()=>{
            v.net.bet=W.betweenness(v.net.g,true);
            if(!b.isConnected)return;
            const pos=this.querySelector('dialog .tw-content');
            pos.innerHTML=metrics(v,this.name);
            pos.focus();
          },20);
        }
      });
      this.render();
    }
    save(target,reopen){
      store.set(KEY,this.s);
      this.render();
      this.querySelector(target==='person'?'[data-k=person]':target==='compare'?'[data-compare]':'[data-open=materials]')?.focus({preventScroll:true});
      if(reopen){this.open('materials');this.querySelector(`[data-k=${reopen}]`)?.focus();}
    }
    render(){
      const mat=k=>network(W.Mat.get(k)||W.Mat.get(W.FALLBACK[k]));
      const L=mat(this.s.left),R=mat(this.s.right),id=this.s.person;
      const left=measure(L,id),right=measure(R,id);
      this.views={left,right};
      const groups=people(L,R);
      const name=this.name=k=>label(L,k)||label(R,k)||k;
      const rightName=k=>isSong(L?.m)&&R?.m.id===SHEN?name(k):label(R,k)||name(k);
      const person=(k)=>{
        const display=name(k)===rightName(k)?name(k):name(k)+' / '+rightName(k);
        return option(k,display+(k===display?'':`（${k}）`),id);
      };
      const pick=groups.map((group,i)=>group.length?`<optgroup label="${['两图均有','仅左图','仅右图'][i]} · ${group.length} 人">${group.map(person).join('')}</optgroup>`:'').join('');
      const miss=!L?.g.index.has(id)&&!R?.g.index.has(id);
      this.attrs=attributes(W.Mat.get('wang2022-reform'));
      const att=comparison(right,this.attrs);
      const alt=R?.m.id===SHEN&&this.attrs.length;
      this.contrast=att?`<b>${esc(att.name_fanti)}</b>　亲属图中有 <b>${right.degree}</b> 位邻人　／　${this.attrs.length} 人属性表第 ${esc(att.politician_id)} 号，度（degree）为 <b>${esc(att.degree||'空')}</b>。取数范围待核。`:'';
      const message=this.showAttr&&att?this.contrast:interpret(left,right,name);
      const sameSpace=isSong(L?.m)&&R?.m.id===SHEN;
      this.innerHTML=`<div class="tw-tools">
        <label>看谁 <select data-k="person">${miss?option(id,id+'（未见）',id):''}${pick}</select></label>
        <span>${sameSpace?'按 CBDB 编号':'按编号比对，须核同一人'} · 两图共有 ${groups[0].length} 人</span>
        <div class="tw-actions">${btn('materials','换材料与查来源')}<button data-pair="${toy.left}">八人例</button><button data-pair="${SONG}">复位</button></div>
      </div>
      <div class="tw-grid">${panel('left',left,name)}${panel('right',right,rightName)}</div>
      <div class="tw-prompt"><p aria-live="polite">${message}</p>
        ${alt?`<div>${att?`<button data-compare aria-pressed="${!!this.showAttr}">${this.showAttr?'回到问题':'对照属性表'}</button>`:''}${btn('attrs','查属性原值')}</div>`:''}</div>
      <dialog aria-labelledby="tw-title"></dialog>`;
    }
    open(key){
      const dialog=this.querySelector('dialog');
      this.pane=key;
      const [side,mode]=key.split('-'), v=this.views[side];
      let title,body;
      if(key==='materials'){
        title='两张图的材料范围';
        body=`<p>本页按编号联动。编号相同也请先核对姓名。换表后仍保留所选编号，未收录时可另选人或复位。自备边表可从页顶“导入表格”加入。</p>
        <div class="tw-mats">${sourceSelect(this.views.left.net,'left')}${sourceSelect(this.views.right.net,'right')}</div>`;
      }else if(key==='attrs'){
        title='137 人属性表与亲属图';
        body=`<p class="tw-em">${this.contrast||'下列三人供对照。当前编号没有与摘表核定的对应关系。'}</p>${attrTable(this.attrs,this.s.person)}
          <p>亲属图按文件 5375317 的边表数不同邻人。另表的 degree 依哪一张网计算，尚待核实。两处数值各随原始依据保留。</p>`;
      }else{
        title=`${side==='left'?'左图':'右图'} · ${mode==='rows'?'边表':'图与指标'} · ${this.name(v.id)}`;
        body=mode==='rows'?ledger(v):metrics(v,this.name);
      }
      dialog.innerHTML=`<header><h2 id="tw-title">${esc(title)}</h2><button data-close autofocus>返回双图 ×</button></header><div class="tw-content" tabindex="0">${body}</div>`;
      const back=this.querySelector(`[data-open="${key}"]`);
      dialog.onclose=()=>{dialog.replaceChildren();back?.focus({preventScroll:true});};
      dialog.showModal();
    }
  }
  register('two-net-lab',TwoNetLab);
})();
