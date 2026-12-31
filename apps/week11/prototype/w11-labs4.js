/* 第十一周附录 D20–D22　候选，未经教师确认 */
(() => {
  'use strict';
  const {esc:h,register}=window.Deck;
  const W=window.W11, {RunLab,button:b,select:sel,row,note,pair,title,num,labels,short}=W.writing;
  const V=window.W11_STATIC2, I=window.W11_PUBLIC.iterater, intents=window.W11_STATIC.iterater;
  const glossary=window.Deck.DATA.glossary.categories.flatMap(c=>c.terms);
  const glosses=[
    [4,'意图','先对读两句。语句更通顺，论断的范围也可能变了。'],
    [2,'审读','把每条可核的陈述和依据放在一起，逐项检查。'],
    [3,'植入','在副本里有意造错并记下位置，再查有多少被发现。'],
    [0,'矩阵','纵读一列，看各家对同一个问题的不同回答。'],
    [5,'账本','记录自己认可的改法、理由和适用范围，保留改前改后两例。']
  ];
  labels.push('材料、数据与工具','概念讲解表','从案例回到论文');
  short.push('课后查阅','独立查阅','案例整理');
  const list=(k,label,n,items)=>sel(k,label,num(n,items.length),items.map((v,i)=>[i,v]));
  const switcher=(k,items,at)=>row(items.map(([v,z])=>b(k+':'+v,h(z),at===v,'aria-pressed="'+(at===v)+'"')).join(''));
  const link=(href,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+h(href)+'">'+h(label)+' ↗</a>';
  class Appendix extends RunLab {
    connectedCallback(){this.classList.add('appendix');super.connectedCallback();}
    render(){
      const key=this.contains(document.activeElement)?document.activeElement.dataset.k:null;
      super.render();
      if(key)this.focus(key);
    }
    footer(s){
      const a=this.pid==='D20'?[0,1,2]:[3,1,4],j=a.find(i=>i===s.brief);
      const hint=this.pid==='D20'?'扩充丁一、丁二 · 讲义附录六。权限按本课材料逐项查。':'案例整理 · “出处”注明读到哪一部分。';
      return '<div class="wr-def">'+row(a.map(i=>b('hint:'+i,glosses[i][1],j===i,'aria-pressed="'+(i===j)+'"')).join('')+b('dict','词条 ↗'))+
        '<p>'+(j===undefined?hint:glosses[j][2])+'</p></div>'+b('records','备份');
    }
    open(mode,key){
      if(mode!=='word')return super.open(mode,key);
      const term=glosses[this.s.brief]?.[0]??(this.pid==='D20'?4:0);
      document.querySelector('concept-table').lookup(this,key,glossary[term].term);
    }
    clickItem(k,i){
      if(k==='hint')this.set({brief:this.s.brief===+i?null:+i});
      else if(k==='dict')this.open('word',k);
      else if(k==='visit')this.jump(i,'visit:'+i);
      else this.pick(k,i);
    }
    change(k,v){if(k)this.pick(k,v);}
  }
  W.appendix={Appendix,list,switcher};
  const sets=()=>{
    const fig=window.W11_EXAMPLES['edits.fig10'].edits.map(e=>({id:e.edit_id,before:e.before,after:e.after,shown:e.intention_shown,gold:e.intention}));
    return {fig10:fig,iterater:(I?.items||[]).map(e=>({...e,id:e.rev_id,gold:e.gold_intention}))};
  };
  const samples=sets();
  const chip=(k,v,html,on,style='')=>b(k+':'+v,html,on,'aria-pressed="'+on+'" data-result="'+style+'"');
  class Materials extends Appendix {
    defaults(){return {filter:'all',mine:{},set:I?'iterater':'fig10'};}
    content(s,t){
      if(t===0){
        const rows=V.materials.filter(m=>s.filter==='all'||(s.filter==='pub'?m[4]:!m[4]));
        const n=num(s.mat,rows.length),[id,name,used,bound,,where]=rows[n];
        return switcher('filter',[['all','全部'],['pub','公开包'],['class','受限材料']],s.filter)+
          '<div class="ap-strip">'+rows.map(([v],j)=>chip('mat',j,v,j===n)).join('')+'</div>'+
          '<article class="ap-entry"><strong>'+id+'　/　'+rows.length+' 份中第 '+(n+1)+' 份</strong>'+title(h(name))+
          '<p>讲义 '+h(used)+'　·　'+h(where)+'</p></article>'+
          '<p class="ap-rule">'+h(bound)+'</p>'+
          note('按本课收录形式区分，公开包中的文字不代表原文件也可以再分发。D13 书稿另限本机，未刊投稿不在包内。');
      }
      if(t===1){
        const i=num(s.dataset,V.datasets.length),[name,what,how,lic]=V.datasets[i];
        const tool=V.tools.findIndex(x=>x[1]===name);
        return row(list('dataset','练习数据',i,V.datasets.map(x=>x[0]))+'<small>第 '+(i+1)+' / '+V.datasets.length+' 项</small>')+
          pair(title('能查到什么？')+h(what),title('可以怎样练？')+h(how))+
          row(note('许可 · '+h(lic))+(tool>=0?b('resource:'+tool,'查工具与网址 ↗'):'')+(i===0?b('try:3','试标修改意图'):''))+
          note('这批材料多为英文或理工科论文。把评测结果用于中文史学写作前，先核对材料与错误类型。');
      }
      if(t===2){
        const i=num(s.tool,V.tools.length),[svg,name,how,lic,url]=V.tools[i];
        return row(list('tool','工具与资源',i,V.tools.map(x=>x[1]))+'<small>第 '+(i+1)+' / 11 项</small>')+
          '<div class="ap-tool"><img width="184" height="184" src="assets/qr/'+h(svg)+'" alt="'+h(name)+' 二维码">'+
          '<article>'+title(h(name))+'<p>'+h(how)+'</p>'+note('讲义所列许可或性质 · '+h(lic))+link(url,url)+'</article></div>'+
          note('扫码或点网址访问外站。使用前请核对许可，课堂限用材料请留在本机。');
      }
      if(t===4)return title('一致率怎样算？')+
        pair(title('一致条数 ÷ 已标条数')+'每处修改只算一条。改判以后重新统计，清空选择就从分母中扣去。',title('为什么会碰巧相同？')+'两人都偏用某一类，即使各自猜，也可能同选。本页没有校正偶然一致，见第十周甲五。')+
        (I?note(h(I.citation)+' · '+link(I.source,'人工标注句级测试集')+' · '+h(I.file)+' · '+h(I.sha_revision.slice(0,8))+' · '+h(I.license))+
        note('五类各取两条，打乱顺序，未抽“其他”。样本不能说明各类意图在原库里的比例。'):'')+row(b('try:3','回到标注'));
      const it=s.set==='iterater'&&!!I,items=it?samples.iterater:samples.fig10;
      const n=num(it?s.it:s.fig,items.length),x=items[n],mine=s.mine[x.id]||'';
      const ag=W.L.labelAgreement(items.map(r=>({...r,mine:s.mine[r.id]})));
      const label=Object.fromEntries(intents.map(([k,z])=>[k,z]));
      const mark=mine?(mine===x.gold?'同':'异'):'';
      const diff=(it?W.L.sampleDiff:W.L.charDiff)(x.before,x.after);
      const version=k=>diff.map(d=>!d[k]?'':d.tag==='equal'?h(d[k]):'<mark>'+h(d[k])+'</mark>').join('');
      const choices=it?'ITERATER · 英文十条':'图 10 · 教学构造';
      const poster=items.map(({id,gold},j)=>{
        const value=s.mine[id],z=value?(value===gold?'同':'异'):'';
        return chip('sample',j,(j+1)+'<small>'+(z||'·')+'</small>',j===n,z);
      }).join('');
      return row((I?sel('set','样本',s.set,[['iterater','ITERATER · 英文十条'],['fig10','图 10 · 教学构造']]):choices)+
        '<strong aria-live="polite">一致率 '+(ag.n?ag.agree+'/'+ag.n+' · '+W.pct(ag.rate):'—')+'</strong><small>未标 '+(items.length-ag.n)+'</small>')+
        '<div class="ap-strip ap-samples">'+poster+'</div>'+
        '<div class="ap-compare">'+pair('<strong>改前</strong><p>'+version('a')+'</p>','<strong>改后</strong><p>'+version('b')+'</p>')+'</div>'+
        row('我的判断 '+sel('mine','我的判断',mine,[['','未标'],...intents.map(([k,z])=>[k,z])])+
        '<span role="status" data-result="'+mark+'">'+(mine?(it?'原标 ':'按理由 ')+label[x.gold]+' · '+(mark==='同'?'相同':'不同'):'标后看原标')+'</span>')+
        note(it?h(x.id)+' · '+h(I.file)+' 第 '+h(x.line)+' 行 · '+(/^\d{4}\.\d{4,5}$/.test(x.doc_id)?link('https://arxiv.org/abs/'+x.doc_id,'arXiv '+x.doc_id):h(x.doc_id)):'讲义图 10 · 第 '+h(x.id)+' 条 · 教学构造。'+(mine?'原列“'+label[x.shown]+'”，按理由判“'+label[x.gold]+'”。':'标后对照表列和理由。'));
    }
    pick(k,v){
      const s=this.s;
      if(k==='filter')this.set({filter:v,mat:0});
      if(k==='set')this.set({set:v});
      if(k==='mine'){
        const a=samples[s.set],id=a[num(s.set==='iterater'?s.it:s.fig,a.length)].id;
        this.set({mine:{...s.mine,[id]:v||null}});
      }
      if(k==='sample')this.set({[s.set==='iterater'?'it':'fig']:+v});
      if(['mat','dataset','tool'].includes(k))this.set({[k]:+v});
      if(k==='try'||k==='resource'){this.set(k==='try'?{tab:3}:{tab:2,tool:+v});this.focus('tab:'+this.s.tab);}
    }
  }
  register('materials-lab',Materials);
})();
