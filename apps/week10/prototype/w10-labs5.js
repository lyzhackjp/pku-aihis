/* 第十周 D20　候选，未经教师确认。 */
(() => {
  'use strict';
  const {esc:h,register,download}=window.Deck;
  const {L,Mat:M,Through:T,reading,parseAny}=window.W10;
  const {Reading,num,btn,sel,choice,line,title,note,pair,steps,parts,panel}=reading;
  const SYSTEMS = [
    { id: '中村', who: '中村正直', text: '草案 6 月 10 日前后提交文部大臣，后被搁置。' },
    { id: '元田', who: '元田永孚', text: '以 6 月 17 日的"教育大旨"案为起点，有原案、修正案与再修正案。' },
    { id: '井上', who: '井上毅', text: '草案数量最多，海後编号至井上草案二十三（另有十九ノ二）。麻尾一览列井上系 68 份（含同文抄本与参考草案）；多数没有日期，海後"修正過程の分析によって比較し、前後の関係を明らかにする"排定先后。成文以井上稿为底本，经元田往复修正，再经文部、内阁与天皇几轮修改而成。' },
  ];
  const CLAIMS = {
    kaigo: { who: '海後宗臣', first: '井上文书中写在法制局十行罫纸上的一份（海後书中所印为除去墨笔修改的复原；讲义 3.1 对齐图所用即此）',
      why: ['用纸与 6 月 20 日致山県书翰相同', '井上自笔', '本文比较居最早', '山県转送芳川的初稿与此"全く同じ"，只有三处删除订正'], ref: '海後宗臣『教育勅語成立史研究』（著作集第十巻，1981）目次与第 368—371 页' },
    inada: { who: '稲田正次', first: '芳川顕正文书中写在内阁罫纸上的一份，开头作"我カ祖我カ宗國ヲ肇ムルコト久遠ニ……"；海後所定那一份，稲田称"井上の次稿"',
      why: ['井上 6 月底把初稿送元田征求意见，元田 6 月 29 日的修正案（元田文书）多处看得出是照着芳川文书这一份改的', '几份草案逐句比较，这一份处在最早的位置', '对海後所举各条逐条讨论，认为不足以证明海後那一份就是初稿（第 199—200 页的论证只读了要点）'], ref: '稲田正次『教育勅語成立過程の研究』（講談社，1971）第 198—200 页' },
    asao: { who: '麻尾陽子', first: '以芳川文书本为"草案一"，海後所定初稿为"草案二"——在这一点上从稲田',
      why: ['麻尾逐稿重排。付録（一）第 381–404 页列井上系 68 份，含同文抄本和参考草案。本课于 2026 年 11 月 18 日逐条点数。', '"草案二"录文与海後复原本有出入（无"山海八道"一句、作"凡ソ古今"等），可能录的是墨笔修改后的状态，待查（B-07）'], ref: '麻尾陽子《教育勅語の成立——草案の推敲過程を中心に》（中央大学博士论文，2014）序章与第二章第二节' },
  };
  const orders=['order_kaigo','order_inada','order_asao'];
  const labels=['海後','稲田（推定）','麻尾'];
  const names=['中村','元田','井上'];
  const fields=['draft_id','system','author','date_raw','date_basis','paper','holder','source_ref',...orders,'name_kaigo','name_inada','name_umetani','asao_label'];
  const rank=v=>/^[1-9]\d*$/.test(String(v))&&Number.isSafeInteger(+v)?+v:null;
  const basis=v=>({dated:'有日期',inferred:'推定',none:'无',有:'有日期',有日期:'有日期',推定:'推定',无:'无',無:'无'})[v]||'未标';
  function groups(rows,order,dedupe,hide){
    const sorted=rows.filter(r=>!hide||rank(r[order])).sort((a,b)=>(rank(a[order])??Infinity)-(rank(b[order])??Infinity));
    const out=[];
    for(const r of sorted){
      const n=rank(r[order]),last=out.at(-1);
      if(dedupe&&n&&last?.n===n)last.rows.push(r);
      else out.push({n,rows:[r]});
    }
    return out;
  }
  function importRows(parsed){
    if(!parsed.head||!parsed.rows?.length||parsed.head.some(k=>/^(api_?key|authorization|key)$/i.test(k.trim())))throw Error();
    const map=Object.fromEntries(window.W10.KINDS.drafts.fields.map(([key,,,aliases])=>[key,aliases.find(a=>parsed.head.includes(a))]));
    const rows=parsed.rows.map(row=>Object.fromEntries(fields.map(k=>[k,row[map[k]||k]??''])));
    if(!L.validDrafts(rows)||/\"(?:api_?key|authorization|key)\"\s*:/i.test(JSON.stringify(rows)))throw Error();
    return rows;
  }
  const idOf=r=>String(r.draft_id);
  const ref=r=>typeof r==='object'&&r?[r.citation,r.page?'第 '+r.page+' 页':''].filter(Boolean).join(' '):r;
  class Drafts extends Reading {
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('change',async e=>{
        const f=e.target.files?.[0];if(!f)return;
        try{
          const rows=importRows(parseAny(await f.text(),f.name));
          const start=T.get().drafts.length;
          T.get().drafts.push(...rows);
          this.message='已加入 '+rows.length+' 份。';
          this.save({system:rows[0].system.slice(0,2),selected:'t'+start,hideUnranked:false,offsets:{}});
        }catch{this.message='未导入，原表保留。请核编号、三系、日期依据和正整数位次。';this.render();}
        this.querySelector('input[type=file]')?.focus();
      });
    }
    sourceLine(){return '扩充乙一 · 课后进阶 · 教学转述。位次只在同一系统内比较。';}
    rows(){
      const tag=(list,prefix)=>(list||[]).map((r,i)=>({...r,key:prefix+i}));
      return [...tag(M.state().drafts?.rows,'m'),...tag(T.get().drafts,'t'),
        ...(T.get().page_state.imports||[]).flatMap((x,i)=>x.kind==='drafts'?tag(x.rows,'i'+i+'-'):[])];
    }
    act(k){
      this.message='';
      const s=this.s;
      if(k==='claims'){this.save({tab:1});this.querySelector('[data-k=claim]').focus();return;}
      if(k==='tpl')return download('w10-drafts-template.csv','\uFEFF'+fields.join(',')+'\n','text/csv');
      if(k==='merge'||k==='hide')return this.save({[k==='merge'?'dedupe':'hideUnranked']:s[k==='merge'?'dedupe':'hideUnranked']===false,offsets:{}});
      if(k.startsWith('sys:'))return this.save({system:names[+k.split(':')[1]],selected:'',pick:null,offsets:{}});
      if(k==='methods'){
        const m=M.state().drafts;
        const text=[m?.basis,...orders.map(o=>m?.orders?.[o]),m?.date_rule].filter(Boolean);
        const pages=(text.length?text.map(x=>typeof x==='string'?x:JSON.stringify(x)):[
          '本机表据麻尾 2014 年论文付録（一）第 381–404 页整理。含抄本和参考草案。海後、麻尾各按编号排。同位不等于同一份稿。',
          '稲田没有给稿件编号。本课据该书第八至十三章的讨论次序和麻尾所列称呼推定，须逐稿核对。“未排”只表示本表没有相应位次。',
          '有日期包括稿上或所在文书有日付。仅见于研究者称呼或考证的标为推定。自填表须另核依据。'
        ]).flatMap(t=>parts(t,112));
        let i=0;return panel('本机表的编排依据',()=>'<p>'+h(pages[i])+'</p>'+steps('method',i,pages.length),k=>{i+=k.startsWith('next')?1:-1;});
      }
      if(k==='detail'){
        const r=this.active;if(!r)return;
        const pages=[['编号',idOf(r)],['署名或作者',r.author],['日期',r.date_raw],['用纸',r.paper],['所藏',r.holder],['海後',r.name_kaigo],['稲田',r.name_inada],['梅渓',r.name_umetani],['麻尾所录题名与日付',r.asao_label],['出处',ref(r.source_ref)]]
          .flatMap(([key,v])=>parts(v||'未录',110).map(txt=>[key,txt]));
        let i=0;return panel('逐稿核对',()=>line(sel('field',pages.map(([k],j)=>(j+1)+' · '+k),i,'原表栏目'))+'<p>'+h(pages[i][1])+'</p>'+steps('record',i,pages.length),
          (k,v)=>{i=k==='field'?+v:i+(k.startsWith('next')?1:-1);});
      }
      super.act(k);
    }
    change(k,v){
      this.message='';
      if(k==='group')return this.save({selected:this.view[+v].rows[0].key,offsets:{}});
      if(k==='order')return this.save({order:v,selected:this.s.selected||this.active?.key||'',offsets:{}});
      super.change(k,v);
    }
    D20(){
      const s=this.s;
      if(!this.tab)return pair(
        title('海後宗臣 · 井上文书')+'<blockquote>法制局十行罫纸</blockquote><p>海後把墨笔修改前的文字复原，认定这是井上毅的初稿。</p>'+note('用纸与六月二十日书翰相同，又有井上笔迹。'),
        title('稲田正次 · 芳川文书')+'<blockquote>内阁罫纸</blockquote><p>稲田把这一稿排在前面，把海後认定的初稿叫作“井上の次稿”。</p>'+note('回看元田六月二十九日的修正案，哪些字句像是从这一稿改来的？')
      )+line(btn('claims','查三家依据')+note('纸张能沿用多久？对齐能否告诉我们谁改了谁的稿？'));
      if(this.tab===1){
        const c=CLAIMS[s.claim]||CLAIMS.kaigo;
        return line(sel('claim',Object.fromEntries(Object.entries(CLAIMS).map(([k,x])=>[k,x.who])),s.claim||'kaigo','研究者'))+
          pair(title('哪一份是初稿')+'<p>'+h(c.first)+'</p>'+note(h(c.ref)),title('据什么判断')+c.why.map((x,i)=>'<p><small>0'+(i+1)+'</small>　'+h(x)+'</p>').join(''));
      }
      if(this.tab===3){
        const draft=M.text('inoue-kaigo-draft'),final=M.text('chokugo-seibun');
        const result=draft&&final?L.align(draft,final,{unit:'char'}).stats:null;
        return pair(title('海後所定初稿')+(result?'<strong>'+result.variants+' 处异文</strong>相同 '+result.equal+' 字':note('缺少录文。请从材料说明载入本机包。'))+note('与成文按字对齐，不归一。海後书第 370–371 页。'),
          title('稲田所定初稿')+'<p>芳川文书本全文未录。</p>'+note('据稲田书第 198 页另录后，可在 D08 自选文字对齐。'))+
          line('<a href="#D08">D08 对齐 ↗</a>'+note('异文多少不能证明稿件先后。'));
      }
      const rows=this.rows(),system=s.system||names.find(n=>rows.some(r=>r.system.includes(n)))||'井上';
      const order=s.order||orders[0],same=s.dedupe!==false,hide=s.hideUnranked!==false;
      const all=rows.filter(r=>r.system.includes(system)),list=this.view=groups(all,order,same,hide);
      const wanted=all.find(r=>r.key===s.selected)||(!s.selected&&all.find(r=>r.draft_id===s.pick));
      const gi=list.findIndex(x=>x.rows.includes(wanted)),g=list[gi<0?0:gi];
      const r=this.active=gi<0?g?.rows[0]:wanted;
      const extra=SYSTEMS[names.indexOf(system)]||SYSTEMS[2];
      const inputs=line('<label>加入草案表 <input aria-label="加入草案表" type="file" accept=".csv,.tsv,.json"></label>'+btn('tpl','空表头')+btn('methods','编排依据'));
      const top=line(choice('sys',names,names.indexOf(system))+sel('order',Object.fromEntries(orders.map((k,i)=>[k,labels[i]])),order,'排序依据'));
      const controls=line(btn('merge','合并同位',same)+btn('hide','隐去未排',hide)+note(all.length+' 份 → '+list.length+' 格'));
      const select=g?line(sel('group',list.map(x=>(x.n||'未排')+' · '+idOf(x.rows[0])+(x.rows.length>1?' 等'+x.rows.length+'份':'')),Math.max(0,gi),'按位次选稿')+
        (g.rows.length>1?sel('selected',Object.fromEntries(g.rows.map(x=>[x.key,idOf(x)])),r.key,'同位稿件'):'')):'';
      const info=r?title(h(idOf(r).slice(0,24)))+
        '<div class="ref-grid">'+orders.map((k,i)=>'<div class="'+(order===k?'chosen':'')+'">'+labels[i]+'<b>'+(rank(r[k])||'未排')+'</b></div>').join('')+'</div>'+
        line('<b class="date-kind" data-basis="'+h(basis(r.date_basis))+'">'+h(basis(r.date_basis))+'</b>'+btn('detail','逐栏核对'))+
        this.chunk('meta',[r.date_raw||'日期未录',r.paper,r.holder,ref(r.source_ref)||'出处未录'].filter(Boolean).join(' · '),56):
        title(extra.who)+note(extra.text)+note(rows.length?'本系暂无可显示稿件，可取消隐去未排。':'逐稿表未载入。本机表含 92 份，含抄本。也可按空表头自填。');
      const hidden=wanted&&gi<0;
      const warning=hidden?'<b role="status" style="color:var(--brick)">'+
        (r?'原稿在此家未排，暂显另一稿。':'本系在此家没有排定位次的稿件。')+'取消隐去可回原稿。</b>':'';
      const message=this.message||(!hidden?'稲田次序由本课推定，待逐稿核。':'');
      return top+pair(controls+select+note(warning)+inputs+(message?note(h(message)):''),info);
    }
  }
  register('drafts-lab',Drafts);
})();
