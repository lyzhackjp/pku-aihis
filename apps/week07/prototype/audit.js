/* 第七周 D22–D26 · 候选，未经教师确认。回放读公开留件，页内计算另标。 */
(() => {
  'use strict';
  const {register,esc,store,rerender}=window.Deck;
  const {btn,tabs,hint,label,at,chunks,pager,glossary,words,foot}=window.W7Folio;
  const {Pack,align}=window.W7;
  const duo=(a,b)=>'<div class="op-duo"><section>'+a+'</section><section>'+b+'</section></div>';
  const row=a=>'<div class="op-line">'+a+'</div>';
  const big=a=>'<p class="op-quote">'+a+'</p>';
  const src=a=>'<p class="op-source">'+a+'</p>';
  const warn=a=>'<p class="op-msg" role="status">'+esc(a)+'</p>';
  const hi=a=>'<mark>'+esc(a)+'</mark>';
  const flags=(k,t,v)=>'<label class="tick"><input type="checkbox" data-k="'+k+'" '+(v?'checked':'')+'>'+t+'</label>';
  const select=(k,t,list,i)=>'<label class="jump">'+t+'<select data-k="'+k+'">'+list.map(([v,w])=>
    '<option value="'+esc(v)+'" '+(String(i)===String(v)?'selected':'')+'>'+esc(w)+'</option>').join('')+'</select></label>';
  const picks=(k,t,items,i)=>select(k,t,items.map((x,j)=>[j,(j+1)+'　'+x]),i);
  const cut=(t,n=28)=>[...String(t)].length>n?[...String(t)].slice(0,n).join('')+'…':String(t);
  const nav=(s,list)=>tabs('tab',list,s.tab);
  const missing=()=>warn('这一份记录没有载入。请检查本周公开材料，或切换到其他练习。');
  function excerpt(text,word,radius=16){
    const a=word?text.indexOf(word):-1;
    if(a<0)return warn('原文中无此字串。');
    return fragment(text,a,a+word.length,radius);
  }
  function fragment(t,a,b,n=16){
    const pre=[...t.slice(0,a)],post=[...t.slice(b)];
    return src((pre.length>n?'…':'')+esc(pre.slice(-n).join(''))+hi(t.slice(a,b))+
      esc(post.slice(0,n).join(''))+(post.length>n?'…':''));
  }
  function leaf(s,t,key='offset',size=88){
    const parts=chunks(t,size),j=at(s[key],parts.length);
    return '<div class="facsimile">'+esc(parts[j])+'</div>'+pager(key,j,parts.length);
  }
  // 手输原文可能每行只有几个字。以 390 宽时的行高和行宽留出翻段、查词与对齐控件。
  // 保留换行、空行和原始偏移，三档视口使用同一分段，切换视口后仍在原段。
  function manuscriptParts(text,lines=3){
    const parts=[];
    let page='',row=1,col=0;
    for(const ch of String(text??"").match(/\r\n|[\s\S]/gu)||[]){
      const newline=/[\r\n\u2028\u2029]/u.test(ch);
      const width=ch==='\t'?2:1;
      if(!newline&&col+width>16){row++;col=0;}
      if(row>lines){parts.push(page);page='';row=1;col=0;}
      page+=ch;
      if(newline){row++;col=0;}else col+=width;
    }
    parts.push(page);
    return parts;
  }
  window.W7Folio.manuscriptParts=manuscriptParts;
  function textLeaf(s,text,key='offset',lines=3){
    const parts=manuscriptParts(text,lines),j=at(s[key],parts.length);
    return '<div class="facsimile manuscript">'+esc(parts[j])+'</div>'+pager(key,j,parts.length);
  }
  // 课程已核引文，逐项取自 docs/week07/papers.json。
  const refs={
    "willard2023": [
        "Willard & Louf, arXiv:2307.09702v4, 摘要首句",
        "In this article we show how the problem of neural text generation can be constructively reformulated in terms of transitions between the states of a finite-state machine.",
        "本文说明，神经文本生成问题可以构造性地重新表述为有限状态机中状态之间的转移。"
    ],
    "anthropic_so": [
        "Anthropic, “Structured outputs”（官方文档）",
        "Structured outputs guarantee schema-compliant responses through constrained decoding",
        "结构化输出通过约束解码保证回复符合 schema。"
    ],
    "openai_so": [
        "OpenAI, “Introducing Structured Outputs in the API”, 2024-08-06, “Limitations and restrictions”节",
        "For example, the model may still make mistakes within the values of the JSON object (e.g., getting a step wrong in a mathematical equation).",
        "例如，模型仍可能在 JSON 对象的值上出错（比如数学算式里有一步算错）。"
    ],
    "tam2024": [
        "Tam et al., arXiv:2408.02442v3, 摘要",
        "Surprisingly, we observe a significant decline in LLMs reasoning abilities under format restrictions.",
        "出乎意料的是，我们观察到在格式限制下大模型的推理能力显著下降。"
    ],
    "langextract_readme": [
        "google/langextract README，“Precise Source Grounding”条",
        "Maps every extraction to its exact location in the source text, enabling visual highlighting for easy traceability and verification.",
        "把每一项抽取映射到原文中的确切位置，并以可视化高亮方便追溯与核验。"
    ]
};
  function reference(s,keys,names){
    const j=at(s.cite,keys.length),[by,en,zh]=refs[keys[j]];
    return tabs('cite',names.map((v,i)=>[i,v]),j)+duo(label(esc(by))+'<p class="english" lang="en">'+esc(en)+'</p>',
      label('教学译述 · 非已出版译文')+src(esc(zh))+
      hint(['结构约束可以表示成允许的状态转移。','遇到拒答或长度上限，还要检查结束原因。','逐项回查，格式合格仍可能填错值。',
        '所引为预印本。讲义所引会议版本待核。.txt 更换提示与解析后报告 GSM8K 0.78 对 0.77，不宜一概而论。'][j]));
  }
  const options=[['1085',31],['1067',22],['"不詳"',18],['null',12],['1000',9],['"未見"',8]];
  function decode(s){
    const top=nav(s,[['mask','屏蔽候选'],['path','逐步生成'],['cite','查出处']]);
    if(s.tab==='cite')return top+reference(s,['willard2023','anthropic_so','openai_so','tam2024'],['状态机','格式','值','推理争议']);
    const legal=w=>/^\d+$/.test(w)||(s.nul&&w==='null');
    const entries=options.filter(([w])=>legal(w)),z=entries.reduce((a,[,p])=>a+p,0);
    const toggle=row(flags('nul','允许 null',s.nul)+hint('教学构造　·　必填键 death_year'));
    if(s.tab==='path'){
      const out=legal(s.choice)?s.choice:'1085',path=[...out,'}'],i=at(s.step,path.length+1);
      const trail=path.map((x,j)=>'<span class="'+(j<i?'done':j===i?'now':'')+'">'+x+'</span>').join('');
      return top+toggle+duo(label('选一条允许的路径')+tabs('choice',entries.map(([x])=>[x,x]),out)+
        '<div class="trail">'+trail+'</div>'+hint('逐字符示意，末步闭合对象。真实词元可以包含多个字符。'),
        label('已生成　·　'+i+' / '+path.length)+big('<code>{"death_year": '+esc(path.slice(0,i).join(''))+'</code>')+
        row(btn('step:'+Math.min(i+1,path.length),'下一步',null,i===path.length?'disabled':'')+btn('step:0','重来'))+
        hint(i<path.length?'下一字符为 '+path[i]+'。':out==='null'?'保留了未见这个判断。':'整数符合格式，年份还缺证据。'));
    }
    const bars=options.map(([w,p])=>'<div class="prob '+(legal(w)?'':'masked')+'"><code>'+esc(w)+'</code><span>'+p+'%</span>'+
      '<i><b style="width:'+(legal(w)?100*p/z:0)+'%"></b></i><strong>'+(legal(w)?(100*p/z).toFixed(1)+'%':'屏蔽')+'</strong></div>').join('');
    return top+toggle+duo(label('六个完整候选　/　原权重 → 归一后')+bars,
      label('保留的权重　·　'+z+'%')+big('1085　'+hi((3100/z).toFixed(1)+'%'))+
      src(s.nul?'可以填 null，最高权重仍是 1085。':'本例只能写一个整数。')+
      hint('假设选段未载卒年。按保留的总权重重算，31 ÷ '+z+' ≈ '+(31/z).toFixed(3)+'。')+btn('tab:path','试走一条路径'));
  }
  const extracts={A:'songshi_wanggui_excerpt__A',F:'songshi_wanggui_excerpt__A-free',B:'songshi_wanggui_excerpt__B'};
  const details=[
    ['生年','birth_year','年六十七','选段未载生年。按虚岁从元丰八年推算，1085 − 67 + 1 = 1019。'],
    ['卒年','death_year','五月，卒於位，年六十七','上承元丰八年，讲义换算为 1085。'],
    ['参知政事','參知政事','熙寧三年，拜參知政事','十二月丁卯见《續資治通鑑》卷六十八，换历见 D14。'],
    ['右补阙','右補闕','曾祖永，事太宗為右補闕','这句写曾祖永。先核对主语，再核对年份。'],
    ['别名','aliases','字禹玉','王禹玉是拼出的称呼。选段还写到岐國公、文恭和三旨相公。'],
    ['左仆射','尚書左僕射兼門下侍郎','五年，正三省官名，拜尚書左僕射兼門下侍郎','承元丰纪年，讲义换算为 1082。'],
    ['从兄琪','qi','從兄琪','A 型把王琪的生卒填作零。对照中没有第二张卡。'],
    ['籍贯','native_place','成都華陽人','籍贯有据，后徙舒须另记。']
  ];
  function card(persons,k){
    const x=persons.find(p=>p.name==='王珪');
    if(k==='qi'){
      const q=persons.find(p=>p.name==='王琪');
      return q?q.birth_year+' / '+q.death_year:'未列';
    }
    if(!x)return '未列';
    if(k==='aliases')return x.aliases.join('、');
    return Object.hasOwn(x,k)?String(x[k]):String(x.offices.find(o=>o.title===k)?.year??'未列');
  }
  function compare(s,A,F,text){
    const i=at(s.field,details.length),[title,k,basis,note]=details[i];
    const pair=[['A 型',A],['无约束',F]].map(([title,persons],j)=>'<div class="'+(s.v===(j?'F':'A')?'active':'')+'">'+
      hint(title)+big(esc(card(persons,k)))+'</div>').join('');
    return duo(picks('field','核对',details.map(x=>x[0]),i)+'<div class="values">'+pair+'</div>'+
      hint('王珪　生年 '+esc(card(s.v==='F'?F:A,'birth_year'))+'　卒年 '+esc(card(s.v==='F'?F:A,'death_year')))+
      hint('对照还多一句“只输出 JSON”。两次输出不能单独证明某个数值的成因。'),
      label('《宋史》卷三一二　/　'+title)+excerpt(text,basis)+hint(note));
  }
  function mentions(s,r,text){
    const ms=r.recovered?.mentions;
    if(!ms?.length)return missing();
    const opts=['全部',...new Set(ms.map(x=>x.entity_type))];
    const ty=opts.includes(s.ty)?s.ty:'全部',list=ms.filter(m=>ty==='全部'||m.entity_type===ty);
    const i=at(s.pickIndex,list.length),m=list[i];
    const flags=[!text.includes(m.evidence)?'证据不在原文':'',/或/.test(m.refers_to)&&m.basis==='原文直接记载'?'所指存疑':'',
      /^今/.test(m.refers_to)?'今地代古地':'',m.entity_type==='人物'&&m.surface.length>=4?'请核人物边界':''].filter(Boolean);
    return duo(label(r.usage.completion_tokens+' 词元截断 · 恢复 '+ms.length+' 条称呼')+
      row(select('ty','类型',opts.map(v=>[v,v]),ty)+picks('pickIndex','称呼',list.map(x=>x.surface),i))+
      src(esc(m.surface)+' → '+hi(m.refers_to??'null'))+hint(esc(m.entity_type)+'　·　'+esc(m.basis))+
      hint('原答不是合法 JSON。未读出完整事件，不能记作史料无事。'),
      label('模型引文')+src(esc(m.evidence))+label('选段原字')+excerpt(text,text.includes(m.evidence)?m.evidence:m.surface,10)+
      (flags.length?warn(flags.join(' · ')):hint(m.surface==='奇警'?'“奇警”形容王珪，模型却把它认作人物。':'字串相同，仍须核对类型和所指。')));
  }
  function checks(s,A,F,text){
    const results=[A,F].map(group=>window.W7L.rules(group,text));
    const show=(title,x,key)=>{
      const i=at(s[key],x.length);
      return label(title+'　·　'+x.length+' 处提示')+(x.length?src(esc(x[i].join('　')))+pager(key,i,x.length):hint('未触发规则。'));
    };
    return row(hint('查卒后任官、虚岁、未满十五年、零年和同年四职以上。后两项及年龄下限只提示复查。'))+
      duo(show('A 型',results[0],'ruleA'),show('无约束',results[1],'ruleF'))+
      row(hint('“參知政事”填 1053 仍可通过时间顺序检查。请对照“熙寧三年”。'))+
      row(btn('goField:2','回到任官原句'));
  }
  // 回放按运行和页签各记一处。练习稿独立，改稿才回到首段。
  const readingKey=s=>s.v==='X'?'exercise':s.v+'-'+s.tab;
  function changeReading(s,k,v){
    const positions=s.positions??={},tabs=s.lastTab??={};
    positions[readingKey(s)]=s.offset;
    if(['A','F','B'].includes(s.v))tabs[s.v]=s.tab;
    if(k==='tab')s.tab=v;
    if(k==='v'){s.v=v;s.tab=tabs[v]||'pair';}
    if(k==='goField')Object.assign(s,{v:'A',field:+v,tab:'pair'});
    s.offset=positions[readingKey(s)]??0;
  }
  function replay(s,p){
    const top=tabs('v',[['A','A 型'],['F','无约束'],['B','B 型'],['R','验算'],['X','练习'],['L','现场']],s.v);
    if(s.v==='L')return top+'<live-extract key="d23" input="songshi">须通过本机 HTTP 载入现场组件。</live-extract>';
    if(s.v==='X')return top+duo(label('两分钟　/　改 A 型表格')+src('哪些栏要允许空值？哪里还要另列依据？')+
      ['生年','卒年','任官年'].map((v,i)=>row('<b>'+v+'</b>'+flags('null'+i,'可空',s['null'+i])+flags('cite'+i,'加依据',s['cite'+i]))).join(''),
      label('只改练习，不改运行记录')+'<label>写下理由<textarea data-k="ex" rows="3">\n'+esc(s.ex||'')+'</textarea></label>'+textLeaf(s,s.ex||'先看“年六十七”能直接支持哪一栏。'));
    const E=p?.teach?.extract,text=p?.teach?.inputs?.songshi_wanggui_excerpt;
    const A=E?.[extracts.A]?.parsed?.persons,F=E?.[extracts.F]?.parsed?.persons;
    if(!text||!A?.length||!F?.length)return top+missing();
    if(s.v==='R')return top+checks(s,A,F,text);
    const r=E[extracts[s.v]];
    if(!r?.raw_content)return top+missing();
    const bar=top+nav(s,[['pair','对读'],['raw','原答'],['input','选段'],['prompt','提示'],['params','设置']]);
    if(s.tab==='pair')return bar+(s.v==='B'?mentions(s,r,text):compare(s,A,F,text));
    const runs=label('保存回放 · '+esc(r.run_at.slice(0,10)))+src(esc(r.model_file))+
      hint('CPU · llama-cpp-python '+esc(r.llama_cpp_python)+' · 温度 '+r.temperature+' · '+r.seconds+' 秒')+
      hint((r.constrained_decoding?'约束解码':'无约束')+' · '+r.usage.completion_tokens+' 词元 · '+esc(r.finish_reason))+
      (r.parse_error?warn('原始回复非合法 JSON，已截断。'):'');
    const unit=s.v==='F'&&s.tab==='raw'?48:90;
    const t={raw:r.raw_content,prompt:r.system+'\n\n'+r.user,input:text,params:JSON.stringify(r.schema??null)}[s.tab]||r.raw_content;
    return bar+duo(runs,label(({raw:'原始回复',prompt:'系统提示与用户提示',input:'输入原文',params:'运行记录中的 schema'})[s.tab])+
      leaf(s,t,'offset',unit)+row(btn('offset:0','首段')+btn('offset:'+(chunks(t,unit).length-1),'末段')));
  }

  const jp=[
    ['細川民部少輔','細川民部少輔（高國）','細川民部少輔'],
    ['鷹司前關白','鷹司前關白父子（政平・兼輔）','鷹司前關白父子'],
    ['一條','一條（冬良）前關白','一\n條前關白'],
    ['畠山尾州','畠山尾州（尚順）','畠山尾州'],
    ['大内左京大夫','大内左京大夫（義興）','大\n内左京大夫'],
    ['大樹','今日九州大樹入洛','今日九州大樹入洛']
  ];
  function japan(s,p){
    const top=nav(s,[['pair','称呼'],['event','入洛'],['input','两份输入'],['print','豐國条']]);
    const t=p?.teach,E=t?.extract;
    if(s.tab==='print'){
      const r=E?.ukiyo_toyokuni3_reference__B,z=r?.recovered;
      if(!z?.mentions?.length||!z.events?.length)return top+missing();
      const events=s.kind==='events',list=events?z.events:z.mentions,i=at(s.item,list.length),m=list[i];
      return top+duo(label('『新増補浮世絵類考』歌川豐國条')+tabs('kind',[['mentions','称呼 '+z.mentions.length],['events','事件 '+z.events.length]],s.kind)+
        picks('item','恢复项',list.map(x=>cut(events?x.what:x.surface,12)),i)+
        warn(r.seconds+' 秒，'+r.usage.completion_tokens+' 词元。回复截断，只读完整对象。'),
        label(events?'事件　/　人物与动作':esc(m.entity_type)+'　/　称呼与所指')+
        src(esc(events?m.who:m.surface)+' → '+hi((events?m.what:m.refers_to)??'null'))+
        hint('模型证据　'+esc(m.evidence))+hint('核对“一雄齋”与“月波樓”，两个号是否另指两人？'));
    }
    const names=['dnsr_9-1_p1_reference','dnsr_9-1_p1_ndlocr'];
    if(!names.every(k=>t?.inputs?.[k]&&E?.[k+'__B']?.parsed?.mentions))return top+missing();
    const i=at(s.jp,6),[word,...terms]=jp[i];
    const sides=names.map((key,k)=>{
      const r=E[key+'__B'],text=t.inputs[key];
      const head=label((k?'NDLOCR-Lite 识读':'参照转录')+'　·　'+r.seconds+' 秒');
      if(s.tab==='input')return head+leaf(s,text,k?'ocr':'ref',62);
      if(s.tab==='event'){
        const ev=r.parsed.events?.find(x=>x.evidence?.includes('九州大樹入洛'));
        if(!ev)return head+missing();
        return head+excerpt(text,'今日九州大樹入洛',k?40:18)+hint('模型所列的入京者')+big(hi(ev.who));
      }
      const m=r.parsed.mentions.find(x=>x.surface.includes(word));
      return head+excerpt(text,terms[k],10)+(m?hint('模型标为'+esc(m.entity_type)+'　·　'+esc(m.surface))+big(hi(m.refers_to??'null')):warn('未抽出这一称呼。'));
    });
    const pick=s.tab==='pair'?row(picks('jp','日记称呼',jp.map(([a])=>a==='大樹'?'九州大樹':a),i)):'';
    return top+pick+duo(...sides)+row(hint(s.tab==='input'?'两份输入各自分段，段号不能当作原书页码。':
      s.tab==='event'?'同页綱文说前将军足利义尹入京。识读稿把“細川政賢”移到了八日条前。':
      i===5?'两次都抽出“大樹”，都未连到义尹。“九州”的解释仍待核。':'看括注保留了谁的判断。两份输入还存在漏字、换行与错位。'));
  }

  const tang='王珪，字叔玠，諡懿。';
  const presets=[['tang','叔玠'],['tang','叔珠'],['songshi','參知政事'],['songshi','王禹玉'],['dnsr','九州大樹']];
  const source=(p,k)=>k==='tang'?tang:p?.texts?.[k==='songshi'?'songshi_wanggui_excerpt':'dnsr_p1_excerpt']?.text;
  const status={match_exact:'精确',match_fuzzy:'模糊',match_lesser:'部分精确',match_greater:'扩展匹配'};
  function runs(s,p){
    const R=p?.runs?.d25_langextract,r=R?.runs;
    if(!Array.isArray(r)||r.length!==4)return missing();
    const j=at(s.runIdx,4),run=r[j],list=run.extractions;
    if(!list?.length)return missing();
    const a=at(s.ex,list.length),x=list[a],song=run.input==='songshi_wanggui',text=source(p,song?'songshi':'dnsr');
    const table='<div class="dist"><div><b>分词</b><b>精确</b><b>模糊</b><b>无位置</b></div>'+
      r.slice(song?0:2,song?2:4).map((z,k)=>'<div>'+btn('runIdx:'+(song?k:k+2),k?'按字':'默认',z===run)+
        ['match_exact','match_fuzzy','无位置'].map(st=>'<span>'+z.extractions.filter(e=>(e.status||'无位置')===st).length+'</span>').join('')+'</div>').join('')+'</div>';
    const piece=x.start==null?warn('无位置，不能标在原文上。'):text?.slice(x.start,x.end)===x.source_span?
      fragment(text,x.start,x.end,18):warn('节录和所存区间不符，停止高亮。');
    return duo(label('LangExtract 3a68580 · 2026-10-28 回放')+
      tabs('material',[['0','王珪传'],['1','大日本史料']],song?0:1)+table+
      hint('同批 '+list.length+' 项　·　输入 '+[...text||''].length+' 字符'),
      picks('ex','抽取项',list.map(e=>cut(e.text,12)),a)+src(esc(x.text)+'　'+hi(status[x.status]||'无位置'))+
      hint(esc(x.class)+(x.start==null?'':'　['+x.start+', '+x.end+')'))+piece+
      (song?btn('ex:'+list.findIndex(e=>e.text==='介甫'),'查“介甫”'):''));
  }
  function hitPager(i,total){
    if(total<2)return '';
    return row(btn('hit:'+((i+total-1)%total),'上一处')+'<b>'+ (i+1)+' / '+total+'</b>'+
      btn('hit:'+((i+1)%total),'下一处'));
  }
  function locationLab(s,p){
    const bar=tabs('view',[['live','试对齐'],['edit','改文字'],['tokens','看分词'],['loc','位置来源'],['run','回放']],s.view);
    if(s.view==='run')return bar+runs(s,p);
    if(s.view==='edit')return bar+duo(label('编辑练习　·　本浏览器保存')+
      '<label>抽取值<input data-k="ext" value="'+esc(s.ext)+'"></label><label>原文<textarea rows="3" data-k="src">\n'+esc(s.src)+'</textarea></label>'+
      hint('原文最多 4000 字符，抽取值最多 48 字符。超过范围请选较短的片段。'),
      label('当前原文　·　分段核对')+textLeaf(s,s.src)+btn('view:live','按当前条件对齐'));
    if(s.view==='loc')return bar+duo(label('位置是谁给出的？')+
      tabs('loc',[['human','人工'],['model','模型'],['exact','事后精确'],['fuzzy','事后模糊']],s.loc)+
      src(({human:'研究者记下卷页和行次。',model:'模型输出字符区间，仍须核对。',exact:'程序找到相同词元。部分精确只覆盖开头。',fuzzy:'程序按顺序寻找相近词元，字形可能不同。'})[s.loc]),
      label('google/langextract　·　README')+hint(esc(refs.langextract_readme[1]))+
      hint('教学译述　'+esc(refs.langextract_readme[2]))+hint('核对回放时，先确认位置所据的版本。'));
    const top=bar+row(presets.map(([,v],i)=>btn('preset:'+i,v,s.ext===v&&s.src===source(p,presets[i][0]),'data-preset="'+i+'"')).join(''));
    if(!s.src?.trim()||!s.ext?.trim())return top+warn('请在“改文字”填入原文和抽取值，或选择上方例子。');
    if([...s.src].length>4000||[...s.ext].length>48)return top+warn('文字超出练习范围。请在“改文字”选短一些的片段。');
    const r=align(s.src,s.ext,{tokenizer:s.tok,threshold:+s.th,lesser:s.lesser});
    const switcher=tabs('tok',[['regex','默认分词'],['unicode','按字']],s.tok);
    const hits=r.allExact||[],idx=at(s.hit,hits.length),[a,b]=hits[idx]||[r.start,r.end];
    if(s.view==='tokens'){
      const tokens=(items,k)=>{
        const longest=items.reduce((n,x)=>Math.max(n,[...x.t].length),0);
        const step=longest>3?2:longest>1?4:8;
        const count=Math.ceil(items.length/step),j=at(s[k],count);
        return '<div class="tokens">'+items.slice(j*step,(j+1)*step).map(x=>'<span>'+esc(cut(x.t,9))+'</span>').join('')+'</div>'+
          '<div role="group" aria-label="'+(k==='block'?'原文':'抽取值')+'分段">'+pager(k,j,count)+'</div>';
      };
      return top+switcher+duo(label('原文　·　'+r.srcTokens.length+' 个词元')+tokens(r.srcTokens,'block'),
        label('抽取值　·　'+r.extTokens.length+' 个词元')+tokens(r.extTokens,'seg')+hint('长词元取前九字，全文在“改文字”。先比连续词元，再按设置检查前缀与模糊匹配。'));
    }
    const long=a!=null&&(b-a>20||/[\n\r\u2028\u2029]/u.test(s.src.slice(a,b)));
    const exact=r.status==='match_exact';
    // 区间单位是 UTF-16，词元从 1 开始。每次按当前命中的起点回查分词表。
    const first=exact?r.srcTokens.findIndex(token=>token.s===a)+1:0;
    const detail=exact?'第 '+first+' 个词元起，连续匹配 '+r.extTokens.length+' 个':
      (!r.status&&r.detail.includes('低于')&&+r.detail.match(/\d+/)?.[0]>=Math.ceil(r.extTokens.length*s.th))?
        '命中分散，窗口密度不足 1/3。':r.detail;
    const match=a==null?warn('无位置'):label(status[r.status]+'　'+r.status.toUpperCase())+
      (long?textLeaf(s,s.src.slice(a,b),'portion',2):fragment(s.src,a,b,11))+
      hint((long?'命中区间':'命中“'+esc(s.src.slice(a,b))+'”')+'　['+a+', '+b+') · UTF-16')+hitPager(idx,hits.length);
    return top+duo(label('抽取值　/　'+(s.src===tang?'唐代王珪 · 教学例句':'按当前原文'))+src(esc(s.ext))+
      switcher+flags('lesser','接受部分精确',s.lesser)+
      '<label class="slider">覆盖阈值 <output>'+Number(s.th).toFixed(2)+'</output><input type="range" min="0.25" max="1" step="0.05" data-k="th" value="'+esc(s.th)+'"></label>',
      match+hint(esc(detail))+(exact?'':hint('模糊匹配还要求窗口密度 ≥ 1/3。逐字比对，留意高亮到哪里为止。')));
  }
  const values=['開封','开封','開封府','禹玉','禹玉 ','1071','熙寧三年','熙寧3年','國貞（1840）','國貞（1850）','成都華陽','成都华阳'];
  const mapping={開:'开',華:'华',陽:'阳',寧:'宁',國:'国',貞:'贞'};
  function clusters(k){
    const groups=new Map();
    values.forEach((v,i)=>{
      let key=v.trim();
      if(k!=='space')key=[...key].map(x=>mapping[x]||x).join('');
      if(k==='suffix')key=key.replace(/[府州县]$/,'').replace(/（.*）/,'');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(i);
    });
    return [...groups].filter(([,g])=>g.length>1);
  }
  const show=v=>'“'+esc(v).replace(/ $/,'␣')+'”';
  const groupOf=s=>clusters(s.keyfn)[at(s.group,clusters(s.keyfn).length)];
  const decisionKey=(s,g)=>s.keyfn+'|'+g.join(',');
  function cleaning(s){
    const gs=clusters(s.keyfn),[key,g]=groupOf(s),d=s.dec[decisionKey(s,g)];
    const set=nav(s,[['groups','逐组判断'],['all','全列核对'],['years','年份']]);
    const picker=tabs('keyfn',[['space','去空格'],['ts','加繁简'],['suffix','再去后缀与括注']],s.keyfn);
    const norm=i=>{
      const group=gs.find(([,ids])=>ids.includes(i))?.[1];
      return group&&s.dec[decisionKey(s,group)]==='merge'?values[group[0]]:values[i];
    };
    const table=ids=>'<div class="matrix"><div><b>原值</b><b>规范值</b></div>'+ids.map(i=>'<div><span>'+show(values[i])+
      '</span><span>'+(values[i]===norm(i)?show(norm(i)):hi(norm(i)))+'</span></div>').join('')+'</div>';
    if(s.tab==='years')return set+duo(label('同列的三种写法')+big('1071　熙寧三年<br>熙寧3年'),
      label('三种键都无法换历')+src('年号只写到年，能径直归入 1071 吗？')+
      hint('熙宁三年十二月丁卯见《續資治通鑑》卷六十八。要有月日和历法才可换算。')+'<a href="#D14">查 D14 历表</a>');
    if(s.tab==='all'){
      const i=at(s.block,3);
      return set+picker+duo(label('十二行　·　␣ 表示一个末尾空格')+table(values.map((_,i)=>i).slice(i*4,i*4+4)),
        label('当前键已判 '+gs.filter(([,g])=>s.dec[decisionKey(s,g)]).length+' / '+gs.length+' 组')+
        pager('block',i,3)+hint('各键分别保留决定。原值始终照录。')+btn('tab:groups','回到本组'));
    }
    const warning=key==='国贞'?'去掉年份，便看不出袭名先后。须核查两处署名各指谁。':
      key==='开封'&&g.length===3?'府和县可能分属两级。去后缀只用于找候选。':'先查上下文。若确指同一对象，才统一到第一行的写法。';
    return set+picker+duo(label('候选 '+gs.length+' 组　·　␣ 为末尾空格')+
      tabs('group',gs.map(([v],i)=>[i,esc(v)]),at(s.group,gs.length))+
      src(g.map(i=>show(values[i])).join('、'))+hint(warning),
      table(g)+row(btn('dec:merge','合并',d==='merge')+btn('dec:keep','不合并',d==='keep')+btn('undo','撤销本组'))+
      hint(d==='merge'?'已按首行统一规范值。':d==='keep'?'保留各行的写法。':'本组待判断。')+btn('reset','撤销全部决定'));
  }

  const pages=[
    [22,'constrain-lab','约束解码','没有卒年，能写什么？',['约束解码','JSON Schema'],decode,
      '示意权重取自旧版练习。只计算六个候选，不调用模型。', {tab:'mask',choice:'1085',step:0}],
    [23,'replay-lab','抽取回放','王珪的生年从何而来？',['证据表','约束解码'],replay,
      '《宋史》卷三一二 · 维基文库录文，CC BY-SA 4.0。2026 年 10 月 24 日 Qwen3-4B 本机回放，现场另列。',{v:'A',tab:'pair',field:0,ty:'全部',pickIndex:2}],
    [24,'ja-inputs-lab','两份日文输入','失去括注，所指还一样吗？',['綱文','实体链接'],japan,
      '『大日本史料』第九編之一 · 本文第 1 页，PDF 页序 29。目验转录待核。同一模型与 B 型规则的保存回放。',{tab:'pair',jp:0,kind:'mentions',item:4}],
    [25,'align-lab','源位置对齐','高亮处和抽取值相同吗？',['源位置对齐','模糊对齐'],locationLab,
      '页内对齐器按 LangExtract 3a68580 简化。选段据《宋史》卷三一二或『大日本史料』第九編之一本文第 1 页。',{view:'live',srcKey:'tang',src:tang,ext:'叔珠',tok:'unicode',th:'0.75',lesser:true,loc:'exact',runIdx:0,ex:0}],
    [26,'clean-lab','数据清洗','“開封”和“開封府”能合并吗？',['数据清洗','襲名'],cleaning,
      '教学构造 · 浏览器用小字表计算。最宽一档另去府、州、县及括注。各档分别判断，撤销不改原值。',{tab:'groups',keyfn:'ts',group:0,dec:{}}]
  ];
  function restore(n,defaults,o){
    const s={word:'',offset:0,...defaults,...o};
    if(n===22)s.nul=[true,'true'].includes(o.nul);
    if(n===23){
      if(o.ty==='all')s.ty='全部';
      if(o.pick&&o.pickIndex==null){
        const ms=Pack.get()?.teach?.extract?.[extracts.B]?.recovered?.mentions;
        if(ms)s.pickIndex=Math.max(0,ms.filter(m=>s.ty==='全部'||s.ty===m.entity_type).findIndex(m=>m.evidence===o.pick));
      }
    }
    if(n===24&&o.ukiyo&&!o.tab)s.tab='print';
    if(n===25)s.lesser=[true,'true'].includes(s.lesser);
    if(n===26){
      s.dec={...o.dec};
      if(!['space','ts','suffix'].includes(s.keyfn))s.keyfn='ts';
      for(const [key,g] of clusters(s.keyfn)){
        if(['merge','keep'].includes(s.dec[key]))s.dec[decisionKey(s,g)]=s.dec[key];
        delete s.dec[key];
      }
    }
    return s;
  }
  class Lab extends HTMLElement{
    connectedCallback(){
      if(this.n)return;
      this.def=pages.find(r=>r[1]===this.localName);
      this.n=this.def[0];this.key='w7-d'+this.n;
      this.s=restore(this.n,this.def[7],store.get(this.key,{})||{});
      this.classList.add('folio','audit');
      this.setAttribute('data-needs-pack','');
      this.addEventListener('click',e=>this.act(e.target.closest('[data-op]')));
      this.addEventListener('input',e=>this.update(e.target));
      this.addEventListener('keydown',e=>{
        const group=e.target.closest('.choices');
        if(!group||e.isComposing||e.keyCode===229||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.stopPropagation();e.preventDefault();
        const all=[...group.querySelectorAll('button')];
        all[(all.indexOf(e.target)+all.length+(e.key==='ArrowRight'?1:-1))%all.length].click();
      });
      this.render();
    }
    save(){store.set(this.key,this.s);}
    packChanged(){
      if(this.n===23&&this.s.v==='L')return;
      if(this.n===23&&this.s.pick){
        const old=store.get(this.key,{});
        if(old.pick&&old.pickIndex==null)this.s=restore(this.n,this.def[7],old);
      }
      this.render();
    }
    update(t){
      const k=t.dataset.k,s=this.s;
      if(!k)return;
      if(k==='th'){
        s.th=t.value;s.portion=0;this.save();
        const old=this.querySelector('.op-duo>section+section');
        if(!old)return;
        const temp=document.createElement('div');
        temp.innerHTML=locationLab(s,Pack.get());
        old.replaceWith(temp.querySelector('.op-duo>section+section'));
        this.querySelector('output').textContent=Number(s.th).toFixed(2);
        return;
      }
      s[k]=t.type==='checkbox'?t.checked:t.value;
      if(k==='nul'){s.step=0;if(!s.nul&&s.choice==='null')s.choice='1085';}
      if(k==='ty')s.pickIndex=0;
      if(k==='src'||k==='ext'||k==='lesser'){s.hit=0;s.block=0;s.seg=0;s.portion=0;}
      if((this.n===23&&k==='ex')||(this.n===25&&k==='src'))s.offset=0;
      this.save();this.render();
    }
    act(b){
      if(!b)return;
      const s=this.s,op=b.dataset.op,[k,v]=op.split(':');
      if(this.n===23&&s.v==='L'&&k==='v'&&this.querySelector('live-extract')?.busy)return;
      if(k==='book')return glossary(s.word||words[this.n][0],b);
      if(k==='word')s.word=s.word===v?'':v;
      else{
        if(this.n===23&&['tab','v','goField'].includes(k))changeReading(s,k,v);
        else if(k==='dec'||k==='undo'){
          const id=decisionKey(s,groupOf(s)[1]);
          if(k==='undo')delete s.dec[id];else s.dec[id]=v;
        }else if(k==='reset')s.dec={};
        else if(k==='keyfn'){
          const byKey=s.byKey??={};
          byKey[s.keyfn]={group:s.group,block:s.block||0};
          Object.assign(s,{keyfn:v,group:0,block:0},byKey[v]);
        }
        else if(k==='choice')Object.assign(s,{choice:v,step:0});
        else if(k==='preset'){
          const [srcKey,ext]=presets[+v];
          Object.assign(s,{srcKey,ext,src:source(Pack.get(),srcKey)||'',offset:0,hit:0,block:0,seg:0,portion:0});
        }else if(k==='tok')Object.assign(s,{tok:v,block:0,seg:0,hit:0,portion:0});
        else if(k==='hit')Object.assign(s,{hit:+v,portion:0});
        else if(k==='material'||k==='runIdx'){
          const byRun=s.byRun??={};
          byRun[s.runIdx]=s.ex;
          s.runIdx=k==='material'?2*Number(v)+Number(s.runIdx)%2:+v;
          s.ex=byRun[s.runIdx]??0;
        }else if(k==='kind'){
          const byKind=s.byKind??={};
          byKind[s.kind]=s.item;
          s.kind=v;s.item=byKind[v]??0;
        }
        else s[k]=v;
      }
      this.save();this.render();
      const all=[...this.querySelectorAll('[data-op]')];
      (all.find(x=>x.dataset.op.startsWith(k+':')&&x.textContent===b.textContent)||all.find(x=>x.dataset.op===op)||all.find(x=>x.dataset.op.startsWith(k+':')&&
        (!b.textContent||x.textContent===b.textContent))||all.find(x=>x.getAttribute('aria-pressed')==='true'))?.focus({preventScroll:true});
    }
    render(){
      const [n,,name,title,,body,credit]=this.def;
      const end=foot(n,this.s,n===24&&this.s.tab==='print'?'『新増補浮世絵類考』歌川豐國条 · 2026 年 10 月 24 日 Qwen3-4B 本机抽取，截断后容错读取。':n===23&&this.s.v==='L'?'现场运行 · 检查材料权限与发送范围。回放和本次运行分开。':credit);
      // 现场任务运行期间保留原组件和中止控件。
      if(n===23&&this.s.v==='L'&&this.querySelector('live-extract')){
        this.querySelector('.op-foot').outerHTML=end;
        return;
      }
      rerender(this,'<header class="op-heading">'+label('第七周　/　D'+n+'　·　'+name)+'<h1>'+title+'</h1></header>'+
        '<article class="op-work">'+body(this.s,Pack.get())+'</article>'+end);
    }
  }
  for(const [n,tag,,,terms] of pages){words[n]=terms;register(tag,class extends Lab{});}
})();
