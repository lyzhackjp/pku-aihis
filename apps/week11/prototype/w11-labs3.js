/* 第十一周 D15–D19  脚注与核验  候选，未经教师确认 */
(() => {
  'use strict';
  const {esc:h,register,download}=window.Deck;
  const W=window.W11,{L,Through:T,Mat:M}=W;
  const {RunLab,button:b,select:sel,row,note,pair,title,num,pages,paper,textBox,labels,short}=W.writing;
  const S=window.W11_STATIC,V=window.W11_STATIC2,EX=window.W11_EXAMPLES;
  labels.push('换页以后，“同上”指哪条？','目录和脚注对得上吗？','这一页能支持这句话吗？','哪些判断由我负责？','换一份材料，先做哪两步？');
  short.push('脚注与分页','模型与引文','练习甲 · 两人一组','使用说明与贯穿记录','材料与步骤 · 进阶');
  const hints=['4.1　模拟只改网页。练习甲的脚注是普通文字。','4.2　条目相近，仍须查原书或原刊。','4.3　注明页码体系。理由中写明依据和改法。','结语　使用说明随论文提交。五张表按需选用。','扩充乙〇　建议的次序可以依材料调整。'];
  const terms=[['域代码',6,'域里保存条目编号和定位。刷新时，显示的引文会随条目更新。'],
    ['审读',2,'深度审读要把论断与证据放在一起核查。只看著录，判断不了转述是否成立。'],
    ['矩阵',0,'按同一问题对照多种材料。每一格只记录该材料在这一项上的情况。']];
  const list=(k,t,v,a)=>sel(k,t,num(v,a.length),a.map((x,i)=>[i,x]));
  const field=(k,t,v)=>'<label>'+t+'<input data-k="'+k+'" value="'+h(v??'')+'"></label>';
  const narrow=()=>matchMedia('(max-width:760px)').matches;
  const msg=t=>'<small role="status">'+h(t||'')+'</small>';
  const jump=(id,label)=>b('visit:'+id,label||('去 '+id+' ↗'));
  const menu=(k,a,at)=>row(a.map((t,i)=>b(k+':'+i,h(t),i===at,'aria-pressed="'+(i===at)+'"')).join(''));
  class Notes extends RunLab {
    connectedCallback(){this.classList.add('refs');super.connectedCallback();}
    render(){
      const key=this.contains(document.activeElement)?document.activeElement.dataset.k:null;
      super.render();
      if(key)this.focus(key);
    }
    footer(s){
      const j=terms.findIndex(([x])=>x===s.brief);
      return '<div class="wr-def">'+row(terms.map(([t],i)=>b('term:'+i,t,i===j)).join('')+b('dict','词条 ↗'))+
        '<p>'+(j<0?hints[+this.pid.slice(1)-15]:terms[j][2])+'</p></div>'+b('records',this.pid==='D18'?'快速备份':'备份');
    }
    open(mode,k){
      super.open(mode,k);
      if(mode==='word'){
        this.word=terms.find(([x])=>x===this.s.brief)?.[1]??(this.pid==='D15'?6:this.pid==='D19'?0:2);
        this.render();this.focus('back');
      }
    }
    clickItem(k,i,j){
      if(k==='term')this.set({brief:this.s.brief===terms[i][0]?'':terms[i][0]});
      else if(k==='dict')this.open('word',k);
      else if(k==='visit'){
        if(this.pid==='D15'&&i==='D17')pointToNote(6,1);
        if(this.pid==='D18'&&i==='D17'){
          const {rows}=tables()[4],r=rows[num(this.s.row18,rows.length)];
          if(/^D17-[1-8]$/.test(r?.reg_id))pointToNote(Number(r.reg_id.slice(4))-1,2);
        }
        if(this.pid==='D17'&&i==='D18'){
          const id='D17-'+(num(this.s.which,8)+1),rows=T.get().register.filter(r=>r.kind==='note_check');
          const index=rows.findIndex(r=>r.reg_id===id);
          Object.assign(T.pageState(i),{tab:0,stage:4,row18:Math.max(0,index),target18:0,content18:0,reason18:0});
          T.save();
        }
        this.jump(i,k+':'+i);
      }
      else this.act?.(k,i,j);
    }
    onInput(e){
      if(e.target.matches('textarea,input[type=text],input:not([type])'))this.edit?.(e.target.dataset.k,e.target.value);
    }
    onChange(e){
      if(!e.target.matches('textarea,input[type=text],input:not([type])'))return super.onChange(e);
    }
  }

  let doc,loading,failed=false;
  class Exercise extends Notes {
    content(s,t){
      if(failed)return note('练习甲未能读取。请核对公开包中的 Word 文件，刷新重试。');
      if(doc)return this.view(s,t);
      loading??=L.parseDocx(M.docx('jia_draft.docx')).then(d=>{doc=d;},()=>{failed=true;});
      if(!this.waiting){this.waiting=true;loading.then(()=>this.render());}
      return note('读取练习甲的正文与脚注…');
    }
  }
  class Footnote extends Exercise {
    defaults(){return {breakAfter:6,style:'ibid',restart:true};}
    view(s,t){
      if(t===1){
        const i=num(s.norm,S.norms.length),[who,what,where]=S.norms[i];
        return menu('norm',['陈澧','严耕望','仲伟民','社科规定','旧刊规','现行举例'],i)+
          title(h(who))+'<blockquote>'+h(what)+'</blockquote>'+note(h(where))+
          row(jump('D01','回读《引書法》')+b('to:0','再看脚注'));
      }
      if(t===2){
        const i=num(s.wordItem,5),[name,what,how]=S.word5[i];
        return menu('wordItem',['引文域','断开','重编','混排','修订'],i)+
          title(h(name))+pair(h(what),h(how))+
          (i===0?note('教学示意 · 条目 1234，定位第 38 页。切换样式时，条目编号保留。')+'<code>'+h(S.fieldCode)+'</code>':
            note('讲义图 11 · 扩充丙一、丙二。保留带域的原件，桌面编辑和刷新仍待核。'));
      }
      if(t===3){
        const i=num(s.pic,3);
        return menu('pic',['连续编号','每页重编','两种样式'],i)+(i===2?
          title('同一条目，先引第 33–35 页，再引第 38 页')+
          pair('<b>《世界历史》样式</b>同上，第38页。','<b>Chicago 第 18 版注释书目制</b>作者、短题和页码。')+
          note('课前用 Zotero 7.0.32 所附 citeproc-js 1.4.61 离线排样。Word 跨页的实际效果待核。')+
          note('日文会议录再引时，逐项比对会次、号数和发言番号。原件只在本机查阅。'):
          '<img class="ref-shot" src="assets/word/step_5b_'+(i?'perpage':'continuous')+'_mac_word365.png" alt="Mac Word 副本第二页首注'+(i?'①':'⑥')+'">'+
          note('2026 年 11 月 26 日 Mac Word 操作副本。第一页五注，次页首注⑥改①。练习甲第一页六注，模拟⑦改①。'));
      }
      const split=s.breakAfter;
      const ns=doc.footnotes.map((n,i)=>({...n,doc_page:i<split?1:2,text:s.style==='short'&&/^同上/.test(n.text)?S.shortGuo:n.text}));
      const r=L.noteRules(ns,{restart:s.restart,numFmt:doc.settings.numFmt});
      const cell=i=>'<b>稿第 '+ns[i].doc_page+' 页　'+r.notes[i].label+'　<small>总第 '+(i+1)+' 注</small></b>'+
        '<p class="wr-copy">'+(r.notes[i].ibid_first_on_page?'<mark class="fake">'+h(ns[i].text)+'</mark>':h(ns[i].text))+'</p>';
      const other=num(s.other,8),warn=r.notes[6].ibid_first_on_page;
      return row('<label>第 <b>'+split+'</b> 注后分页<input aria-label="分页线" data-k="breakAfter" type="range" min="1" max="7" value="'+split+'"></label>'+
          b('style:ibid','同上',s.style==='ibid')+b('style:short','简式',s.style==='short')+
          b('restart',s.restart?'每页重编':'连续编号',s.restart,'aria-pressed="'+s.restart+'"'))+
        '<div class="ref-strip">'+ns.map((n,i)=>b('other:'+i,r.notes[i].label,i===other&&s.inspect,
          'aria-label="总第 '+(i+1)+' 注" '+(i===split?'data-break="true"':'')+(i===6&&warn?' data-warn="true"':''))).join('')+'</div>'+
        (s.inspect?cell(other)+row(b('inspect','回看郭卫东两注')+note(r.issues.find(x=>x.note_id===ns[other].note_id)?.why||'本条未触发页首“同上”或缺页码提示。')):
          pair(cell(5),cell(6))+
          row('<strong class="'+(warn?'deduced':'')+'">第二页首注 '+r.notes[split].label+'　'+
          (warn?'“同上”指向前一页。':s.style==='short'?'简式标明出处。':'两条引文在同一页。')+'</strong>'+jump('D17','查原页')))+
        note('色线标出分页位置。点注号查全文。第 2 注另缺页码。');
    }
    change(k,v){if(k==='breakAfter')this.set({breakAfter:+v});}
    act(k,i){
      if(k==='other')this.set({other:+i,inspect:true});
      if(k==='inspect')this.set({inspect:false});
      if(k==='restart')this.set({restart:!this.s.restart});
      if(k==='style')this.set({style:i});
      if(['norm','wordItem','pic'].includes(k))this.set({[k]:+i});
    }
  }
  register('footnote-lab',Footnote);

  const bib=()=>EX['bib.jia'].bib.map(({ref_id,text})=>({ref_id,text}));
  const marks=['存在','不存在','著录有误'];
  const fields={author:'作者',year:'年份',title:'题名'};
  function report(s){
    const lines=(v,k,p='')=>v.split('\n').map((t,i)=>({[k]:p+(i+1),text:t.trim()})).filter(x=>x.text);
    const notes=s.own?lines(s.ownNotes,'note_id'):EX['footnotes.jia'].footnotes;
    const refs=s.own?lines(s.ownBib,'ref_id','R'):(s.bib||bib());
    return L.bibCrossCheck(notes,refs,s.links);
  }
  class Cite extends Notes {
    defaults(){return {marks:{},bib:null,own:false,ownNotes:'',ownBib:'',links:{}};}
    content(s,t){
      if(t===0){
        const i=num(s.errorType,3),[a,c]=V.citeErrors[i];
        return menu('errorType',['查存在','查著录','查原页'],i)+title(h(a))+
          pair('<b>风险</b>'+h(c),'<b>分工</b>'+h(V.citeRules[i].replace('（教师 2026-11-24）','')))+
          note(['检索 Zotero 或馆藏，查不到时保留疑问。','对读目录与脚注，核查作者、题名、年份和页码。','转述的意思是否成立，还要回原文读上下文。'][i]);
      }
      if(t===1){
        const i=num(s.study,4),[a,c,d]=V.citeStudies[i];
        const sources=['Scientific Reports 13, 14045','arXiv 2602.06718','arXiv 2605.07723','Data 11(5), 122'];
        return menu('study',sources.map((_,j)=>'C-'+(19+j)),i)+title(h(a))+
          pair('<b>主要考察'+h(d)+'错误</b>'+h(c),'<b>样本与限度</b>'+[
            '伪造率的分母是全部生成引文。实质错误率只在确有其文的引文中计算。',
            '模型生成引文与已刊论文分开统计。1.07% 的分母是论文数。',
            '对四个平台已有引文的估计，不能当作模型生成时的伪造率。',
            '8 条来自人工核读的已刊样本。另有九个模型生成的目录。'][i])+
          note(h(sources[i])+' · 据摘要。以英文与理工科文献为主，未检验史学论文的转述。');
      }
      if(t===2){
        const arr=bib(),i=num(s.item,arr.length),x=arr[i],a=s.marks[x.ref_id];
        const done=arr.filter(r=>s.marks[r.ref_id]),n=done.length;
        return menu('item',arr.map(r=>r.ref_id),i)+note('草拟目录 · 教学构造。此处核原题，编辑副本另算。')+
          '<p class="wr-copy">'+h(x.text.replace('（教学构造的虚构条目）',''))+'</p>'+
          row(sel('mark','判断条目',a||'',['',...marks].map(x=>[x,x||'未判']))+msg(a?'预设答案为“'+V.bibKey[x.ref_id]+'”。':'回馆藏或原件核实。'))+
          '<div class="ref-ratios">'+marks.map(m=>{
            const count=done.filter(r=>s.marks[r.ref_id]===m).length;
            return '<div>'+m+'<strong>'+count+' / '+n+'</strong>'+(n?W.pct(count/n):'待判')+'</div>';
          }).join('')+'</div>'+note('按已判条目统计。与预设相同 '+done.filter(r=>s.marks[r.ref_id]===V.bibKey[r.ref_id]).length+' 条。');
      }
      const switcher=row(b('own:0','练习甲',!s.own)+b('own:1','自填',s.own));
      if(t===4){
        if(s.own)return switcher+note('各栏每行一条。格式如“作者：《题名》，2002 年。”同注多种文献用分号分开。仅存本机。')+
          pair(textBox('ownNotes','脚注',s.ownNotes,'每行一注'),textBox('ownBib','目录',s.ownBib,'每行一条'))+row(b('to:3','两头对'));
        const arr=s.bib||bib(),i=num(s.ref,arr.length);
        return switcher+row((arr.length?list('ref','目录条目',i,arr.map(r=>r.ref_id)):'')+
          b('add','新增')+(arr.length?b('drop','删此条'):'')+b('reset','恢复预置'))+
          (arr[i]?textBox('entry','目录副本 · 教学构造',arr[i].text,'作者：《题名》，年份。'):'目录已空。')+
          row(b('to:3','两头对')+note('编辑或换材料后重新匹配。手动改配只用于当前两表。'));
      }
      const r=report(s);
      const group=num(s.group16,4);
      const mismatches=r.cites.filter(x=>x.fields.length);
      const arr=[r.cites,r.missing,r.refs.filter(x=>!r.matched[x.ref_id].length),mismatches][group];
      const i=num(s.cite,arr.length),c=arr[i];
      const head=row(b('to:4',s.own?'编辑自填':'编辑练习甲')+
        sel('group16','报告',group,['逐项 '+r.cites.length+' 项','未配引用 '+r.missing.length+' 项','目录多出 '+r.orphans_in_bib.length+' 条','著录有别 '+r.changed.length+' 条书目'].map((t,i)=>[i,t])));
      const rule=note(group===3?r.changed.length+' 条书目涉及 '+mismatches.length+' 项引用。逐项核对，页码与转述另核。':
        '作者相同，题名二元组重合至少六成才候选。并列或未识别须手配。页码、转述另核。');
      if(!c)return head+title(r.cites.length||r.refs.length?'这一组没有条目。':'请先填写脚注和目录。')+rule;
      const pick=list('cite','选择来源',i,arr.map(x=>x.ref_id||('注 '+x.note_id+' · 第 '+x.part+' 项')));
      if(group===2)return head+row(pick+note('未找到对应脚注。请在逐项中手配。'))+paper(s,'rhs',c.text||'空条目',90)+rule;
      const ref=r.refs.find(x=>x.ref_id===c.link),f=c.fields.map(x=>fields[x]);
      const match=sel('assign','手动对应',s.links[c.key]??'auto',[['auto','自动 · '+(c.auto||'未配')],['','手定未配'],...r.refs.map(x=>[x.ref_id,x.ref_id])]);
      return head+row(pick+match)+pair('<b>脚注 '+c.note_id+' · '+c.part+'</b>'+paper(s,'lhs',c.text+(c.prior?'　所指 '+c.prior:''),narrow()?47:100),
        '<b>目录 '+h(c.link||'未配')+'</b>'+paper(s,'rhs',ref?.text||(ref?'空条目':c.ambiguous?'有并列项，请手配。':'请核对是否漏列或著录有别。'),narrow()?47:100))+
        note(f.length?'请核对'+f.join('、')+'。'+(f.includes('年份')?h(c.year)+' ↔ '+h(ref.year||'未列'):''):'同注分项核对，简式未载年份时不推算。')+rule;
    }
    edit(k,v){
      const s=this.s;
      if(k==='entry'){
        s.bib??=bib();s.bib[num(s.ref,s.bib.length)].text=v;
      }else s[k]=v;
      this.set({links:{},lhs:0,rhs:0,cite:0},{redraw:false});
    }
    change(k,v){
      const s=this.s;
      if(k==='mark'){s.marks[bib()[num(s.item,6)].ref_id]=v;this.set({});}
      else if(k==='assign'){
        const r=report(s),arr=[r.cites,r.missing,[],r.cites.filter(x=>x.fields.length)][num(s.group16,4)];
        const c=arr[num(s.cite,arr.length)];
        if(v==='auto')delete s.links[c.key];else s.links[c.key]=v;
        this.set({group16:0,cite:r.cites.indexOf(c),rhs:0});
      }else this.set({cite:0,lhs:0,rhs:0,[k]:+v});
    }
    act(k,i){
      const s=this.s;
      if(['study','item','errorType'].includes(k))this.set({[k]:+i});
      if(k==='own'&&s.own!==!!+i)this.set({own:!!+i,links:{},cite:0,group16:0,lhs:0,rhs:0});
      if(['add','drop','reset'].includes(k)){
        const arr=s.bib||bib();
        if(k==='add'){
          let n=1;
          while(arr.some(x=>x.ref_id==='N'+n))n++;
          arr.push({ref_id:'N'+n,text:''});
        }
        if(k==='drop')arr.splice(num(s.ref,arr.length),1);
        this.set({bib:k==='reset'?null:arr,ref:k==='add'?arr.length-1:0,links:{},cite:0,group16:0,lhs:0,rhs:0});
      }
    }
  }
  register('cite-lab',Cite);

  const cols=[['page_ok','页码'],['quote_ok','原话'],['para_ok','转述'],['transfer','转引与体例']];
  const sources=[['mao-history','茅海建（一）'],['mao-conclusion','茅海建（三）'],['guo-2002','郭卫东 2002'],['liu-2005','刘路生 2005'],['huang','黄彰健 1970']];
  const ids=[0,0,0,4,1,2,2,3],starts=[198,200,201,498,175,33,38,48];
  const atNote=(i,tab)=>({which:i,tab,src:sources[ids[i]][0],page:String(starts[i]),positions:{},fn17:0,para17:0,part17:0,ref17:0,meta:false,image:false});
  function pointToNote(i,tab){
    Object.assign(T.pageState('D17'),atNote(i,tab));
    T.save();
  }
  const locate=n=>'第 '+n.doc_page+' 页 '+L.noteLabel(n.number_on_page,doc.settings.numFmt);
  const stamp=t=>{const sec=Math.max(0,600-Math.floor((Date.now()-t)/1000));return Math.floor(sec/60)+'分'+String(sec%60).padStart(2,'0')+'秒';};
  class Check extends Exercise {
    defaults(){return {rows:{},t0:null,src:'mao-history',page:'',positions:{}};}
    render(){
      super.render();
      clearInterval(this.clock);
      const out=this.querySelector('time');
      if(out&&this.s.t0)this.clock=setInterval(()=>{
        if(!out.isConnected||!this.s.t0||Date.now()-this.s.t0>=600000)clearInterval(this.clock);
        if(out.isConnected&&this.s.t0)out.textContent=stamp(this.s.t0);
      },1000);
    }
    view(s,t){
      const ns=doc.footnotes,i=num(s.which,ns.length),n=ns[i],r=s.rows[n.note_id]||{};
      const top=row(list('which','选脚注',i,ns.map((n,j)=>locate(n)+' · 总 '+(j+1)))+
        (t===0?b('time',s.t0?'重新计时':'计时 10 分钟'):'')+
        (s.t0?'<time>'+stamp(s.t0)+'</time>':''));
      const context=()=>pair('<b>正文 · 第 '+n.anchor_para+' 段</b>'+paper(s,'para17',doc.paragraphs[n.anchor_para].text,narrow()?55:150),
        '<b>注文 · '+locate(n)+'</b>'+paper(s,'fn17',n.text,narrow()?58:140));
      if(t===0)return top+context()+row(b('to:1','查出处')+b('to:2','填核验表'))+
        note('教学构造。两人合核八注，找出至少三处问题并写明改法。');
      if(t===1){
        const src=s.src||sources[ids[i]][0],p=s.page||String(starts[i]);
        const choose=sel('src','对照文献',src,sources);
        const back=b('to:0','回正文')+b('to:2','填表');
        if(src==='huang')return top+row(choose+back)+title('黄彰健《戊戌變法史研究》')+
          pair('<b>原书第 498 页</b>整书 PDF 第 505 页（据核读记录）','<b>摘本第 6 页</b>仅作定位，未附页影。')+
          note('台北，中央研究院历史语言研究所，1970 年。引用时标原书页。');
        const txt=M.text(src),parts=[...txt.matchAll(/〔原刊第(\d+)页〕/g)];
        const map=new Map(parts.map((x,j)=>[x[1],txt.slice(x.index+x[0].length,parts[j+1]?.index).trim()]));
        const imgs=M.state().pageImages?.[src]||{};
        const opts=[...new Set([...map.keys(),...Object.keys(imgs).filter(x=>/^\d+$/.test(x))])];
        const pos=s.positions[src]||p;
        const pic=M.pageImage(src,pos),image=typeof pic==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(pic);
        const meta=M.entry(src);
        const head=top+row(choose+back)+row((opts.length?sel('page','选原刊页',pos,[...new Set([pos,...opts])].map(x=>[x,'原刊 '+x+' 页'])):'<b>原刊第 '+h(pos)+' 页</b>')+
          (image?b('image',s.image?'看文字':'看页影'):'')+b('meta',s.meta?'回原页':'版本'));
        if(s.meta)return head+paper(s,'ref17',meta?M.ident(meta):'缺材料身份信息。',100);
        if(image&&(s.image||!map.get(pos)))return head+'<img class="ref-page" src="'+h(pic)+'" alt="原刊第 '+h(pos)+' 页影">';
        return head+(map.get(pos)?paper(s,'part17',map.get(pos),narrow()?118:210)+
          note('录文只供查找。'+(image?'请对照页影。':'本页未附页影，须核纸本或原件。')):
          note('缺此页原文。可从工具栏导入本机材料包，或据原件核验。'))+
          note((src==='guo-2002'||src==='liu-2005'?'知网文字层可能错位。':'')+'按原刊标页，不能据定位判定转述。');
      }
      if(t===2)return top+paper(s,'fn17',n.text,narrow()?65:140)+
        '<div class="ref-form">'+cols.map(([k,l])=>'<label>'+l+sel(k,l,r[k]||'',['','对','有误','存疑','—'].map(x=>[x,x||'未填']))+'</label>').join('')+'</div>'+
        textBox('why','理由与改法（— 表示不适用）',r.reason||'','写出原页、判断和建议。',2)+
        row(b('send','更新 D18')+jump('D18',T.get().register.some(x=>x.reg_id==='D17-'+n.note_id)?'看已送记录 ↗':'看全表 ↗')+msg(this.sent));
      if(s.teacher&&M.teacher()?.answers_43)return row(b('answer','收起答案'))+note('仅限本机 · 4.3 讲评')+
        paper(s,'answer17',M.teacher().answers_43,narrow()?135:240);
      const assist=num(s.assist17,4);
      const bar=menu('assist17',['体例','引号内','引号外','讲评顺序'],assist);
      if(!assist){
        const nr=L.noteRules(ns,{numFmt:doc.settings.numFmt});
        return bar+title('哪些注需要复查？')+pair(...nr.issues.map(x=>{
          const n=ns.find(n=>n.note_id===x.note_id);
          return '<b>'+locate(n)+'</b>'+h(x.why)+(x.rule==='no_page'&&!n.text.includes('转引')?'，也未写“转引”。':'')+b('check:'+n.note_id,'回这条注');
        }))+note('规则看不到第二页②的转述错误。还要回刘路生原文核对。');
      }
      if(assist===3)return bar+title('先讲哪一处？')+
        S.review43.map((x,j)=>row(b('check:'+['3','2','7','8'][j],String(j+1)+'　'+h(x)))).join('')+
        (M.teacher()?.answers_43?row(b('answer','教师模式 · 对照答案')):note('答案只在本机材料包的教师模式中查看。'));
      const actual=sources.slice(0,2).filter(([id])=>M.text(id));
      if(!actual.length)return bar+title('缺茅文节录，未运行比对。')+note('载入本机材料包后重看。无原文时不能把命中数记作零。');
      const mao=actual.map(([id])=>M.text(id)).join('\n');
      const draft=doc.paragraphs.slice(1).map(p=>p.text).join('\n');
      const q=assist===1;
      const a=q?L.quoteCheckAll(draft,mao):L.borrowScan(draft,mao,{k:12}).fragments;
      const j=num(s.hit17,a.length),x=a[j];
      return bar+note(actual.map(([,l])=>l).join('、')+'节录 · '+(q?'引号内相同 '+a.filter(x=>x.status==='exact').length+' / '+a.length:'引号外连续至少 12 字，共 '+a.length+' 处'))+
        (x?row(list('hit17','片段',j,a.map((_,i)=>'第 '+(i+1)+' 处'))+
          '<b>'+h(q?(x.status==='exact'?'原刊 '+x.pages.join('、')+' 页':'未逐字命中，另核出处'):'原刊 '+(x.page||'待查')+' 页 · '+x.len+' 字')+'</b>')+
          paper(s,'match17',q?x.quote:x.text,87):'')+note('只查所列节录。命中不能证明转述正确。');
    }
    act(k,index){
      const s=this.s;
      if(k==='time')this.set({t0:Date.now()});
      if(k==='image'||k==='meta')this.set({[k]:!s[k],ref17:0});
      if(k==='answer')this.set({teacher:!s.teacher,answer17:0});
      if(k==='assist17')this.set({assist17:+index,hit17:0,match17:0});
      if(k==='check')this.pick(+index-1,0);
      if(k==='send'){
        const rows=L.checkedNotes(doc.footnotes,s.rows);
        T.get().register=T.get().register.filter(x=>!(x.kind==='note_check'&&/^D17-[1-8]$/.test(x.reg_id))).concat(rows);
        this.sent='已更新 '+rows.length+' 条';this.set({});
      }
    }
    pick(i,tab){
      this.sent='';
      this.set(atNote(i,tab));
    }
    edit(k,v){
      const s=this.s,id=doc.footnotes[num(s.which,8)].note_id;
      (s.rows[id]??={})[k==='why'?'reason':k]=v;
      this.sent='';
      this.set({},{redraw:false});
      const el=this.querySelector('[role=status]');if(el)el.textContent='更改后请更新';
    }
    change(k,v){
      const s=this.s;
      if(k==='which')this.pick(+v,s.tab);
      else if(k==='src')this.set({src:v,page:({ 'mao-history':'198','mao-conclusion':'175','guo-2002':'33','liu-2005':'48',huang:'498'})[v],part17:0,meta:false,image:false});
      else if(k==='page')this.set({positions:{...s.positions,[s.src]:v},part17:0,meta:false,image:false});
      else if(k==='hit17')this.set({hit17:+v,match17:0});
      else if(cols.some(([id])=>id===k))this.edit(k,v);
    }
  }
  register('check-lab',Check);

  const checks=['引文逐字回原页','转述回原页确认','参考文献目录两头核对'];
  const tabs=[['matrix','综述矩阵','D02'],['diagnosis','诊断意见登记表','D06'],['finding','审读发现登记表','D07'],['edit','修改对照表','D13'],['note_check','注释核验表','D17']];
  const tables=()=>tabs.map(([kind,name,from])=>{
    const t=T.get(),rows=kind==='matrix'?t.matrix:kind==='edit'?t.edits:t.register.filter(r=>r.kind===kind);
    return {kind,name,from,rows};
  });
  const blank={mode:'',web_search:null,attachments:[],checks:[]};
  const current=s=>({...blank,...s.decl});
  class Closing extends Notes {
    defaults(){return {stage:0,decl:{...blank,...T.get().declaration}};}
    content(s,t){
      const d=current(s),all=tables();
      if(!t){
        const i=num(s.stage,5),{rows,kind,name,from}=all[i],j=num(s.row18,rows.length),r=rows[j];
        const nav=menu('stage',['矩阵','诊断','审读','修改','核注'],i)+
          row('<b>'+name+'　'+rows.length+' 条</b>'+jump(from)+(i===3?jump('D14'):''));
        if(!r)return nav+note('表内还没有记录，请回对应页面填写并送入。')+note(L.copyText('D18'));
        const entry=kind==='matrix'?[r.scholar,r.claim,r.relation_to_my_question||'尚未表态']:
          kind==='edit'?[r.location||r.para,(r.removed??r.before)+' → '+(r.added??r.after),
          [r.proposer?.kind==='model'?'模型':'作者',r.intention,r.decision,r.reason].filter(Boolean).join(' · ')]:
          [r.target,r.content,[L.registerDecision(r)||'未定',r.reason].filter(Boolean).join(' · ')];
        return nav+row(list('row18','表内行',j,rows.map((_,n)=>'第 '+(n+1)+' 条'))+
          paper(s,'target18',entry[0]||'未定位',25))+
          pair('<b>记录</b>'+paper(s,'content18',entry[1],narrow()?60:125),'<b>判断与理由</b>'+paper(s,'reason18',entry[2],narrow()?55:105));
      }
      if(t===1){
        const i=num(s.step,3);
        const nav=menu('step',['工具','使用环节','核验'],i);
        const input=(k,t)=>field(k,t,d[k]);
        if(d.unused)return row(b('unused','改为填写使用情况'))+note(L.buildDeclaration(d).text)+row(b('to:3','看草稿'));
        if(i===0)return nav+'<div class="ref-form">'+input('tool','名称')+input('developer','开发者')+input('version','版本')+input('dates','使用日期')+
          '<label>方式'+sel('mode','使用方式',d.mode,[['','待填'],['网页','网页'],['接口','接口'],['本地','本地']])+'</label>'+
          '<label>联网'+sel('web','联网情况',String(d.web_search??''),[['','待填'],['true','是'],['false','否']])+'</label>'+
          input('reasoning','推理模式')+input('temperature','温度')+'</div>'+
          row(b('unused','全文未使用 AI')+note('仅填实际可见参数。按使用环节分别填写。'));
        if(i===1)return nav+'<div class="ref-form">'+input('stage','位置与环节')+input('purpose','具体用途')+input('products','生成了什么')+input('prompts_summary','关键提示与问题摘要')+'</div>'+
           textBox('handling','本人怎样取舍，依据和影响是什么？',d.handling||'','如使用云端，补记成本与权限。代码注明环境与版本。',3);
        return nav+note('按实际完成的核验勾选。目录若由工具起草，请说明怎样与脚注和原件逐条核对。')+
          checks.map((x,i)=>b('check:'+i,(d.checks.includes(x)?'✓　':'')+x,d.checks.includes(x),'aria-pressed="'+d.checks.includes(x)+'"')).join('')+
          textBox('verification','原页、核验结果与目录整理方式',d.verification||'','脚注条目从 Zotero 插入。',2)+
          row(b('confirm',d.confirmed?'已确认责任声明':'本人确认责任声明',!!d.confirmed)+b('to:3','核读草稿'));
      }
      if(t===2){
        const available=all.filter(x=>x.rows.length||d.attachments.some(a=>a.label.endsWith(x.name)));
        return title('哪些记录须随文附上？')+note(L.copyText('D18'))+
          (d.unused?note('已选择全文未使用 AI。'):field('attachmentName','附件名或编号（选填）',d.attachmentName)+
          note('以下只在草稿中列名。请自行附上相应文件。')+
          row(available.map(x=>b('attach:'+all.indexOf(x),x.name,d.attachments.some(a=>a.label.endsWith(x.name)))).join('')||'五张表暂无记录。'))+
          row(b('to:3','看草稿'));
      }
      if(t===3){
        const text=L.buildDeclaration(s.sample18?EX.declaration.declarations[1]:d).text;
        return row(b('example',s.sample18?'返回自己的草稿':'看示例')+
          (s.sample18?'<b>教学构造 · 假设工具与日期</b>':b('copy','复制草稿'))+msg(this.copied))+
          paper(s,'draft18',text,narrow()?124:220)+note('按 11 月 26 日独立说明核实后再提交。正文可以省去附件编号。');
      }
      return title('本机记录')+note('JSON 保存本讲输入和选择，恢复时整份替换。课堂材料包另载。CSV 只摘录五列，不能恢复。请妥善保管，勿上传私人材料。')+
        row(b('export','导出 JSON')+b('csv','导出 CSV')+b('clear','清空本讲记录'))+
        row('<label>恢复 JSON<input data-k="restore" type="file" accept=".json"></label>')+msg(this.msg);
    }
    update(d,redraw=true){
      this.copied='';
      T.get().declaration=d;
      this.set({decl:d,draft18:0,sample18:false},{redraw});
    }
    edit(k,v){this.update({...current(this.s),[k]:v,confirmed:false},false);}
    change(k,v){
      if(k==='row18')this.set({row18:+v,target18:0,content18:0,reason18:0});
      if(k==='web'||k==='mode')this.update({...current(this.s),confirmed:false,...(k==='web'?{web_search:v===''?null:v==='true'}:{mode:v})});
    }
    act(k,i){
      const s=this.s,d=current(s);
      if(k==='stage')this.set({stage:+i,row18:0,target18:0,content18:0,reason18:0});
      if(k==='step')this.set({step:+i});
      if(k==='unused')this.update({...d,unused:!d.unused,confirmed:false});
      if(k==='example'){this.copied='';this.set({sample18:!s.sample18,draft18:0});}
      if(k==='check'){
        const v=checks[i];
        this.update({...d,confirmed:false,checks:d.checks.includes(v)?d.checks.filter(x=>x!==v):[...d.checks,v]});
      }
      if(k==='attach'){
        const [,label,from]=tabs[i],a=d.attachments;
        this.update({...d,confirmed:false,attachments:a.some(t=>t.label.endsWith(label))?a.filter(t=>!t.label.endsWith(label)):[...a,{label,from}]});
      }
      if(k==='confirm')this.update({...d,confirmed:!d.confirmed});
      if(k==='copy'){
        const done=t=>{this.copied=t;this.render();};
        if(!navigator.clipboard)return done('请手动复制。');
        navigator.clipboard.writeText(L.buildDeclaration(d).text).then(()=>done('已复制草稿'),()=>done('请手动复制。'));
      }
      if(k==='csv')download('第十一周五张表.csv',L.tableCSV(JSON.parse(T.export())),'text/csv');
      if(k==='clear'&&confirm('清空本浏览器的第十一周记录？请先备份。')){this.copied='';this.msg='';T.clear();}
    }
  }
  register('closing-lab',Closing);

  class Methods extends Notes {
    defaults(){return {open:null,mine:{sources_in_hand:'',note_count:'',page_systems:'',problem:''}};}
    content(s,t){
      const m=s.mine,a=V.m19;
      if(!t){
        const [x,y]=(s.open||'0|0').split('|').map(Number);
        const [name,where,points]=a.steps[x];
        const codes=['练习甲','已刊文','勅語','自稿'];
        const links=[['D02','D03','D04'],['D05','D06'],['D07','D08','D09'],['D10','D11','D12','D13','D14'],['D15','D16','D17']];
        return '<div class="ref-grid"><small>步骤</small>'+codes.map(v=>'<b>'+v+'</b>').join('')+
          a.steps.map(([step,,cells],i)=>'<b>'+step+'</b>'+cells.map((v,j)=>
            b('cell:'+i+':'+j,v==='—'?'—':x===i&&y===j?'●':'○',x===i&&y===j,
              'aria-label="'+step+' · '+codes[j]+'" aria-pressed="'+(x===i&&y===j)+'"')).join('')).join('')+'</div>'+
          row('<strong>'+name+'　'+h(a.materials[y][1])+'</strong><small>'+h(y===0?'教学构造，中文，八条脚注':a.materials[y][2])+'</small>')+
          title(points[y]==='—'?'本例未设此步。':h(points[y]))+
          note(h(where.replace('本页 ','')))+row(links[x].map(id=>jump(id,id)).join(''));
      }
      if(t===1)return title('我的课程论文')+
        '<div class="ref-form"><label>原文在手'+sel('sources_in_hand','原文在手',m.sources_in_hand,[['','待选'],['yes','是'],['partial','部分'],['no','否']])+'</label>'+
        '<label>主要困难'+sel('problem','主要困难',m.problem,[['','待选'],...Object.keys(L.PROBLEM_STEP).map(x=>[x,x])])+'</label>'+
        field('note_count','脚注条数',m.note_count)+field('page_systems','页码体系',m.page_systems)+'</div>'+
        note('页码体系可填原刊页、PDF 页序或发言番号。脚注超过 30 条，先核注。原文不在手时暂缓深度审读。')+
        row(b('to:2','看推荐顺序'));
      if(!m.sources_in_hand||!m.problem)return title('先选原文在手情况和主要困难。')+row(b('to:1','去填写'));
      if(m.note_count!==''&&(!/^\d+$/.test(m.note_count)||!Number.isSafeInteger(+m.note_count)))return title('脚注数请填非负整数。')+row(b('to:1','回去改'));
      const r=L.recommendSteps(m);
      const step=i=>'<small>第 '+(i+1)+' 步</small>'+title(h(r.first[i]))+h(r.why[i].split('：').slice(1).join('：'));
      return row(b('to:1','回到条件')+note(h(m.problem)+' · '+(m.note_count===''?'注数未填，暂不按数量排序':h(m.note_count)+' 条脚注')))+
        pair(step(0),step(1))+(r.excluded.length?note('原文不在手，只查手边的体例与定位，暂缓深度审读。'):m.sources_in_hand==='partial'?note('只审原文在手的单元。'):'')+
        paper(s,'loc19',r.locator,55)+note('按主要困难选一步，缺第二步时先补逆向大纲，再考虑审读和核注。定位提示不改次序。');
    }
    act(k,i,j){if(k==='cell')this.set({open:i+'|'+j});}
    edit(k,v){this.set({mine:{...this.s.mine,[k]:v},loc19:0},{redraw:false});}
    change(k,v){this.edit(k,v);}
  }
  register('methods-lab',Methods);
})();
