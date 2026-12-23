/* 第七周 D17–D21 · 候选，未经教师确认。 */
(() => {
  'use strict';
  const {register,esc,rerender,store}=window.Deck;
  const {Pack}=window.W7;
  const {cbdbPerson,arr}=window.W7L;
  const {btn,tabs,hint,label,at,chunks,pager,glossary,words,foot,packInput}=window.W7Folio;
  const duo=(a,b)=>'<div class="op-duo"><section>'+a+'</section><section>'+b+'</section></div>';
  const line=t=>'<div class="op-line">'+t+'</div>';
  const big=t=>'<p class="op-quote">'+t+'</p>';
  const src=t=>'<p class="op-source">'+t+'</p>';
  const msg=t=>'<p class="op-msg" role="status">'+esc(t)+'</p>';
  const area=(k,v,l,r=2)=>'<label class="draft">'+l+'<textarea rows="'+r+'" spellcheck="false" data-k="'+k+'">'+esc(v)+'</textarea></label>';
  const nav=(s,opts)=>tabs('tab',opts,s.tab);
  const mark=t=>'<mark>'+esc(t)+'</mark>';
  const flip=(s,bits,key='offset')=>{
    const i=at(s[key],bits.length);
    return (bits[i]||'')+pager(key,i,bits.length);
  };
  const code=t=>'<div class="sample">'+esc(t)+'</div>';
  const read=(s,t,n=72)=>flip(s,chunks(t,n).map(x=>src(esc(x))));
  const track=(t,d,n)=>'<div class="track"><i style="width:'+Math.min(100,d/n*100)+'%"></i></div>'+hint(t);
  const keep=(s,k,n,edit)=>{s[k]={...s[k],[n]:edit};};
  const song='《宋史》卷三一二《王珪传》';
  const text=p=>p?.teach?.inputs?.songshi_wanggui_excerpt||'';
  const choice=[['TRUE','确定'],['PROBABLE','可能'],['FALSE','不支持']];
  const classic={
    tsuneyo:['『後法成寺尚通公記』卷三 · 永正五年六月八日','今日<mark>九州大樹</mark>入洛、於<em>武衞在所</em>令一見','九州大樹在武衞在所吗？','FALSE','入京的是义尹。讲义据日记体例推断，省略的观看者是作者近卫尚通。','『大日本史料』第九編之一，本文第 1 页。略去编者括注。教学转述见对照。'],
    songshi:[song,'接伴契丹使，北使過<em>魏</em>，舊皆盛服入。','接伴使王珪到过魏吗？','PROBABLE','“過魏”的主语是北使。王珪负责接伴，据此推测他也到过魏。','传主由上文补出。维基文库录文，CC BY-SA 4.0。']
  };
  function presence(s,p){
    const isNews=s.ex==='hipe', c=classic[s.ex], a=s.answers[s.ex]||{};
    const series=p?.hipe, docs=series?.docs;
    const d=Array.isArray(docs)&&docs.find(x=>x.document_id==='sn89058133-1920-08-19-a-i0006');
    const pair=d?.sampled_pairs?.find(x=>x.loc_wikidata_QID==='Q495045'&&x.pers_mentions_list?.includes('W. G. ADSMOND. Co. Agent'));
    const top=tabs('ex',[['tsuneyo','尚通公記'],['songshi','王珪传'],['hipe','县报署名']],s.ex)+
      nav(s,[['proof','据哪一句'],['choose','作判断'],['compare','对读'],...(isNews?[['count','看全组'],['full','读全文'],['def','定义']]:[])]);
    if(isNews&&(!pair||!d.text||!pair.loc_mentions_list?.length))return top+msg('未找到县报这一对人地标注。请检查英文训练集，或改读日记与本传。');
    const names=isNews?[pair.loc_mentions_list[0],pair.pers_mentions_list[0]]:[];
    const locs=names.map(w=>d.text.indexOf(w));
    if(locs.includes(-1))return top+msg('标注与原文字面不合，请核对版本。');
    const subject=isNews?'署名人到过 Putnam county 吗？':c[2];
    if(isNews&&s.tab==='def')return top+quote(s,'hipe2026');
    if(isNews&&s.tab==='count'){
      const pairs=docs.flatMap(x=>x.sampled_pairs), both=pairs.filter(x=>x.at==='FALSE'&&x.isAt==='FALSE').length;
      const n=pairs.length;
      return top+duo(label('英文训练集 · 两项均为 FALSE')+big(both+' / '+n+' 对')+
        track('每一对都在同一篇报道里出现。橙色占 '+(100*both/n).toFixed(1)+'%。',both,n),
        label('还有 '+(n-both)+' 对')+src('至少有一项获肯定或可能的标注。')+hint('FALSE 指文本没有支持这项判断。仅凭这一篇，不能断定此人从未到过该地。')+
        hint('HIPE-2026-data v1.0 · '+esc(series.commit?.slice(0,7))));
    }
    if(isNews&&s.tab==='full'){
      // 每段尽量落在行末。保护标注范围，不能把署名劈在两屏。
      const parts=[];
      for(let base=0;base<d.text.length;){
        let end=Math.min(base+160,d.text.length);
        const cut=d.text.lastIndexOf('\n',end-1);
        if(end<d.text.length&&cut>base+84)end=cut+1;
        names.forEach((w,k)=>{if(locs[k]>base&&locs[k]<end&&locs[k]+w.length>end)end=locs[k];});
        parts.push({base,end});base=end;
      }
      const i=at(s.offset,parts.length),{base,end}=parts[i];
      const locate=k=>parts.findIndex(x=>x.base<=locs[k]&&x.end>locs[k]);
      let pos=base,tagged='';
      for(const k of [0,1].sort((a,b)=>locs[a]-locs[b])){
        if(locate(k)!==i)continue;
        tagged+=esc(d.text.slice(pos,locs[k]))+mark(names[k]);
        pos=locs[k]+names[k].length;
      }
      tagged+=esc(d.text.slice(pos,end));
      return top+duo(label('Putnam County Herald · '+esc(d.date))+hint(esc(d.document_id))+
        line(btn('offset:'+locate(0),'定位地名')+btn('offset:'+locate(1),'定位署名'))+
        hint('训练集识读文本，保留换行和识读误差。'),
        '<div class="transcript" lang="en">'+tagged+'</div>'+pager('offset',i,parts.length));
    }
    if(s.tab==='choose'){
      return top+duo(label(isNews?'以刊日 '+esc(d.date)+' 为界':'课堂判断 · 只就所记事件')+src(esc(subject))+
        hint(isNews?'at　刊日之前到过':'这段文字支持吗？')+tabs('at',choice,a.at)+
        (isNews?hint('isAt　刊日当天在场')+tabs('isAt',choice.slice(0,1).concat(choice.slice(2)),a.isAt):''),
        area('why',a.why||'','哪几个字支持你的判断？',3)+hint(isNews?'把县名、写稿人的身份和日期分开考虑。':'古籍两例借用判断档次，不按报纸刊日设问。')+btn('tab:compare','看对照'));
    }
    if(s.tab==='compare'){
      const ready=a.at&&(!isNews||['TRUE','FALSE'].includes(a.isAt))&&a.why?.trim();
      if(!ready)return top+line(msg('先选完判断并写下一句理由。')+btn('tab:choose','补写判断'));
      const ref=isNews?'标注者':'讲义';
      const row=(l,x,y)=>'<div><b>'+l+'</b><span>'+esc(x)+'</span><strong>'+esc(y)+'</strong></div>';
      return top+duo(label(esc(subject))+'<div class="judgment">'+row('依据','你',ref)+
        row(isNews?'at':'在场',a.at,isNews?pair.at:c[3])+(isNews?row('isAt',a.isAt,pair.isAt):'')+'</div>'+
        hint(isNews?(pair.at_explanation||pair.isAt_explanation?'请核对训练集解释字段。':'两项解释均为空。县农业顾问可能到过当地，是课堂推测。'):c[4]),
        label('你的理由')+read(s,a.why,55)+btn('tab:choose','修改判断'));
    }
    if(!isNews)return top+duo(label(c[0])+big(c[1])+hint(c[5]),label('先找动作的主语')+src(c[2])+btn('tab:choose','作判断'));
    const snippet=(i,k)=>{
      const w=names[i],a=locs[i],b=a+w.length;
      return label(k+'　['+a+', '+b+')')+src((a>44?'…':'')+esc(d.text.slice(Math.max(0,a-44),a))+mark(w)+esc(d.text.slice(b,b+24))+(b+24<d.text.length?'…':''))+
        hint(i?'署名 · 县农业顾问，人物编号为空（NIL）。':'苜蓿种植者所在的县 · '+esc(pair.loc_wikidata_QID));
    };
    return top+line(label('Putnam County Herald　·　'+esc(d.date)+'　/　同篇两处，从 0 计，右端不含'))+
      duo(snippet(0,'地名'),snippet(1,'署名'))+line(btn('tab:choose','判断此前与当天'));
  }

  // 有日历小注的卷次另设一项，分开记事之年与被引之年。
  const volumes=[
    ['169','1155 年','王珪面對','八月丁丑。此卷作“兼工部員外郎”，与下一卷的写法有别。'],
    ['170','1155 年','王珪面對即日除監察御史','此处作“兼權工部員外郎”。另有一条详记入对所言。'],
    ['170','1160 年 · 小注','八月沈介論珪','小注引日历，叙述绍兴三十年的事。别把它算入正文的纪年。'],
    ['175','1156 年','王圭卒','卒条作“圭”，官阶也不同。另有其人，还是同一人的异写？']
  ];
  function volumeParts(t,needle){
    const pieces=[],j=t.indexOf(needle);
    for(let start=0;start<t.length;){
      let end=start+49;
      if(t[end-1]==='王')end++;
      if(j>start&&j<end&&j+needle.length>end)end=j;
      pieces.push(t.slice(start,end));
      start=end;
    }
    return pieces;
  }
  function conflict(s,p){
    const top=nav(s,[['year','换历'],['case','卒年与任官'],['book','查三卷'],['record','查编号']]);
    const source=p?.texts;
    if(s.tab==='year'){
      const entry=source?.xzztj_068?.lines?.[0];
      return top+duo(label(song)+big('熙寧三年，拜參知政事。')+
        label('《續資治通鑑》卷六十八')+(entry?src(esc(entry)):msg('卷六十八未载入，请在 D14 核对。')),
        label('同一任命 · 熙寧三年十二月丁卯')+
        '<div class="dates"><b>1070</b><span>跨年</span><strong>1071</strong></div>'+
        tabs('cal',[['jul','儒略历'],['greg','格里历']],s.cal)+
        big(s.cal==='jul'?'1071-01-14':'1071-01-20')+hint('这年农历十二月已跨入次年。保留原值，写明换算所用的历法。')+
        '<a href="#D14">D14 查月表 ↗</a>');
    }
    if(s.tab==='book'){
      const idx=at(s.vol,4),[k,y,needle,why]=volumes[idx],ls=source?.xnyl?.[k]?.lines;
      const bar=tabs('vol',volumes.map(([v],i)=>[i,'卷 '+v+(i===2?' 注':'')]),idx);
      if(!Array.isArray(ls)||!ls[0]?.includes(needle))return top+bar+msg('未找到这处引文，请核四库本对应卷次。');
      const j=ls[0].indexOf(needle);
      const part=ls[0].slice(Math.max(0,j-19),j+needle.length);
      const quote=esc(part).replace(esc(needle),mark(needle));
      const raw=ls.flatMap((t,i)=>volumeParts(t,needle).map(x=>
        label('源文节录 '+(i+1)+' · 含维基标记')+src(esc(x).replace(/王[圭珪]/g,mark))));
      return top+bar+duo(label('李心传《建炎以來繫年要錄》 · '+y)+
        (s.raw?flip(s,raw):src(idx===2?'日歴〔紹興三十年〕'+mark(needle):quote))+
        btn('raw',s.raw?'回到关键句':'逐段读源文'),
        label(idx===2?'〔 〕内为小注纪年，略去模板':'四库本 · 维基文库录文')+src(why)+hint('与点校本尚未对校。')+btn('tab:case','回看时间线'));
    }
    if(s.tab==='record'){
      const person=cbdbPerson(p?.cbdb?.persons?.['1846']), b=person?.BasicInfo;
      if(!b||String(b.PersonId)!=='1846')return top+duo(label('本机材料 · CBDB 1846')+big('要核对哪两个字段？')+
        hint('查卒年和舒州任官的起止年，再看编者注列了哪几卷。'),
        msg('本页尚未取得 1846 号详档。需要第七周课堂包。')+packInput+btn('tab:book','先查三卷原文'));
      const posts=arr(person.PersonPostings,'Posting'), death=Number(b.YearDeath);
      const readYear=v=>Number.isInteger(+v)&&+v>0?+v:null;
      const i=at(s.post,posts.length),o=posts[i];
      const a=readYear(o?.FirstYear),z=readYear(o?.LastYear);
      const reason= !readYear(death)||!(a||z)?'资料不足，不能比较。':
        a>death?'起年晚于卒年 '+(a-death)+' 年。':z>death?'止年晚于卒年。':'所见年值没有晚于卒年。';
      return top+tabs('detail',[['posts','任官'],['notes','编者注']],s.detail)+
        duo(label('课堂包 · 1846 号')+big(esc(b.ChName)+'　卒 '+(readYear(death)||'未详'))+hint(esc(b.IndexAddr))+
          hint('此处读取 API 记录。讲义另核过 2026 年 10 月 24 日单机版。'),
          s.detail==='notes'?read(s,String(b.Notes||'未见备注').replace(/\x7f/g,''),72):
          !o?msg('未查到任官。'):label('任官 '+(i+1)+' / '+posts.length)+src(esc(o.OfficeName)+'　'+esc(o.AddrName))+
          big((a||'未详')+'—'+(z||'未详'))+msg(reason)+pager('post',i,posts.length));
    }
    const v=at(s.point,3);
    return top+line(label('讲义 3.3 据 1846 号提出的疑问 · 点年份查依据'))+
      '<div class="dates years">'+[['1155','王珪面對'],['1156','王圭卒'],['1158—1160','知舒州']].map(([y,t],i)=>
        btn('point:'+i,'<b>'+y+'</b>'+t,v===i)).join('')+'</div>'+
      duo(label('从卒年到任官起年')+big('1158 − 1156 ＝ 2 年')+hint('若两项归于同一人，换历也解释不了。'),
        label(['卷 169 与 170','卷 175','任官与卷 170 小注'][v])+
        src(['两条“面對”写的都是王珪。','本讲推断或有误并。仅凭一字不同，还不能拆成两个人。','小注记 1160 年论珪，可供比对。任官年另据《宋兩淮大郡守臣易替考》。'][v])+
        line(btn('lookup:'+ [0,3,2][v],'读对应卷次')+btn('tab:record','核课堂包')));
  }

  // 摘要与教学译述由本周 papers.json 选取。按同一条文献分别读原句和评测条件。
  const papers={
    "hipe2026": [
      "Moving from named entity recognition and linking (HIPE-2020, HIPE-2022) to reasoning about relationships between entities, HIPE-2026 targets two temporally grounded relation types: $at$, indicating that a person was present at a location at some point prior to a document's publication date, and $isAt$, indicating presence contemporaneous with that date.",
      "HIPE-2026 从命名实体识别与链接（HIPE-2020、HIPE-2022）转向对实体之间关系的推理，处理两种以时间为依据的关系：at 表示某人在文献出版日期之前的某个时刻到过某地，isAt 表示在该日期当时身在此地。",
      "Opitz et al., “Overview of HIPE-2026…”, arXiv:2606.25935v1, 摘要"
    ],
    "guner2023": [
      "评测发布了覆盖多个朝代和领域的”二十四史”评测数据集,共15万余字,包含人名、书名、官职名三种实体超万数。",
      "（中文原文，不另译）",
      "苏祺等：《CCL23-Eval 任务 1 总结报告：古籍命名实体识别（GuNER2023）》，摘要"
    ],
    "evahan2025": [
      "The results indicate that text genre significantly impacts model performance, with historical texts generally yielding higher scores.",
      "结果表明，文体对模型表现有显著影响，史籍文本的得分总体较高。",
      "Li et al., “Overview of EvaHan2025…”, ALP 2025: 156–164, 摘要"
    ],
    "zhang2025": [
      "Our experiments, conducted on the HIPE-2022 (Identifying Historical People, Places and other Entities) dataset, show that LLMs can achieve reasonably strong performance on NER tasks in this setting.",
      "我们在 HIPE-2022（识别历史人物、地点及其他实体）数据集上的实验表明，在这一设置下，大模型在命名实体识别任务上能达到相当不错的表现。",
      "Zhang & Colavizza, arXiv:2508.18090v2, 摘要"
    ],
    "zheng2025": [
      "Experimental results show that the pre-trained and fine-tuned 7B model achieved an F1 score of 0.93, significantly outperforming general-purpose large language models.",
      "实验结果显示，经预训练与微调的 70 亿参数模型 F1 达到 0.93，显著优于通用大模型。",
      "Zheng, Zhu & Bi, ALP 2025: 150–155, 摘要"
    ],
    "gliner2023": [
      "Through comprehensive testing, GLiNER demonstrate strong performance, outperforming both ChatGPT and fine-tuned LLMs in zero-shot evaluations on various NER benchmarks.",
      "经全面测试，GLiNER 表现强劲，在多个命名实体识别基准的零样本评测中优于 ChatGPT 与微调后的大模型。",
      "Zaratiana et al., arXiv:2311.08526v1, 摘要"
    ],
    "buneman1997": [
      "In semistructured data, the information that is normally associated with a schema is contained within the data, which is sometimes called “self-describing”.",
      "在半结构化数据中，通常属于 schema 的那部分信息就包含在数据本身之中，这种数据有时被称为“自描述的”。",
      "Peter Buneman, “Semistructured Data”, PODS 1997, 摘要首句"
    ]
  };
  function quote(s,key){
    const [a,b,c]=papers[key];
    const sentences=[];
    for(const token of a.replace(/\$(at|isAt)\$/g,'$1').split(' ')){
      if(!sentences.length||sentences.at(-1).length+token.length>=204)sentences.push(token);
      else sentences[sentences.length-1]+=' '+token;
    }
    return duo(label(esc(c))+flip(s,sentences.map(t=>'<p class="paper">'+esc(t)+'</p>')),
      label('教学译述 · 非已出版译文')+src(esc(b)));
  }
  const routes=[
    ['词表规则','按词条寻找字串','把“充”单列为人，漏掉表外的“俞充”。','MARKUS 可辅以关键词、正则和手工标记。','查词表是否收了全名。'],
    ['序列标注','逐字判断开头、内部与类型','把“帥”标成官职，或漏标单字地名“慶”。','先预训练，再用有标注的材料微调。','训练材料与这段史传的文体、类别相同吗？'],
    ['通用模型','给出希望识别的类型','生成式模型可能把“珪”写成原句未见的“王珪”。','只说类型是零样本。给几个标注例子是少样本。','GLiNER 直接判断片段类型，无须生成原句。']
  ];
  const reports=[
    [['MARKUS','','莱顿大学魏希德团队 · 可标人名、地名、时间与官职，关联 CBDB。','据 The Digital Orientalist 2023 年 5 月 5 日书评概述。预置范围之外易漏标。']],
    [['GuNER','guner2023','GuNER 2023 · 二十四史，人名、书名、官职名三类。','127 队报名，封闭赛道最佳 F1 为 96.15%，开放赛道为 95.48%。'],
     ['EvaHan','evahan2025','EvaHan 2025 · 13 队提交 77 次运行。','三个测试集的最佳分数来自各自条件。不能据此计算同一模型换文体的降幅。']],
    [['HIPE','zhang2025','历史报纸 · HIPE-2022','作者接着指出，结果仍低于领域全监督模型。'],
     ['7B 微调','zheng2025','中医古籍等 · 领域预训练与微调','论文报告 F1 为 0.93。这一结果有领域训练的条件。'],
     ['GLiNER','gliner2023','小型编码器 · 零样本基准','本文所举基准没有给出本段古汉语的得分。']]
  ];
  function ner(s){
    const i=at(s.st,3),[name,how,err,lesson,ask]=routes[i],list=reports[i], j=at(s.paper,list.length);
    const top=tabs('st',routes.map((r,k)=>[k,r[0]]),i)+nav(s,[['try','预测错法'],['study','评测条件'],['source','出处']]);
    if(s.tab==='try')return top+duo(label(song)+big('珪薦<mark>俞充</mark>帥慶')+
      hint(how+'。'+lesson)+hint(ask),
      area('guess',s.guesses[i]||'',name+' · 你认为会错在哪里？')+
      btn('reveal',s.shown[i]?'收起例子':'看一种可能')+
      (s.shown[i]?label('教学构造 · 未运行')+src(err):hint('分别记下三条路线的预测。')));
    const [short,key,scope,body]=list[j];
    const bar=list.length>1?tabs('paper',list.map((x,k)=>[k,x[0]]),j):'';
    if(s.tab==='source')return top+bar+(key?quote(s,key):
      duo(label('工具介绍 · 书评转述')+src(scope)+hint(body),label('The Digital Orientalist · 2023-05-05')+
        src('A Review of MARKUS: More than Marking Up Classical Chinese')+hint('本课概述工具用法，未在该平台实跑。')));
    if(i===1){
      const series=j?[['A ·《史记》',85.04],['B · 二十四史',90.28],['C · 医籍',84.49]]:[['二十四史',96.15]];
      return top+bar+duo(label('封闭赛道 · 最佳 F1，满分 100%')+series.map(([t,v])=>
        '<div class="score"><b>'+t+'</b><strong>'+v.toFixed(2)+'%</strong></div><div class="track"><i style="width:'+v+'%"></i></div>').join(''),
        label(short)+src(scope)+hint(body)+hint(j?'据讲义分组。摘要合计 12 类，分组类别数待核。':'15 万余字，三类实体合计逾万。'));
    }
    return top+bar+duo(label(short)+big(scope),label('适用范围')+src(body)+hint(ask));
  }

  const example='珪薦俞充帥慶', original=['B-人','O','B-人','I-人','O','B-地'];
  const tags=['O','B-人','I-人','B-地','I-地','B-官','I-官'];
  const lexicon='充 人名\n慶 地名\n俞 人名\n帥 官职';
  const types={人:'人名',地:'地名',官:'官职'};
  function annotate(s){
    const chars=[...s.text], manual=[], errors=[], lex=[], predictions=[];
    let cur=null;
    chars.forEach((ch,i)=>{
      const [tag,type]=(s.tags[i]||'O').split('-');
      if(tag==='B'){
        cur={start:i,end:i+1,word:ch,type:types[type]};manual.push(cur);
      }else if(tag==='I'&&cur&&cur.type===types[type]){
        cur.end++;cur.word+=ch;
      }else{
        if(tag==='I')errors.push(i);
        cur=null;
      }
    });
    const bad=[];
    s.lex.split('\n').forEach((row,i)=>{
      if(!row.trim())return;
      const [word,t,extra]=row.trim().split(/\s+/);
      const type=Object.hasOwn(types,t)?types[t]:t;
      if(extra||!Object.values(types).includes(type))bad.push(i+1);
      else lex.push({word,type,n:[...word].length});
    });
    lex.sort((a,b)=>b.n-a.n);
    for(let i=0;i<chars.length;){
      const h=lex.find(x=>chars.slice(i,i+x.n).join('')===x.word);
      if(!h){i++;continue;}
      predictions.push({...h,start:i,end:i+h.n});i+=h.n;
    }
    return {chars,manual,errors,predictions,bad};
  }
  const span=r=>esc(r.word)+' · '+esc(r.type)+' ['+r.start+', '+r.end+')';
  function bio(s,p){
    const {chars,manual,errors,predictions,bad}=annotate(s);
    const top=nav(s,[['tag','逐字标'],['match','比词表'],['edit','换材料'],['orig','原句']]);
    if(s.tab==='orig'){
      const q=text(p),i=q.indexOf(example);
      return top+duo(label(song)+(i<0?msg('未检出原句。'):src(esc(q.slice(i-8,i))+mark(example)+esc(q.slice(i+6,i+16))))+
        hint('维基文库录文 · 选段中第 '+(i<0?'？':[...q.slice(0,i)].length+1)+' 字起。'),
        label('讲义图例')+big('珪　俞充　慶')+hint('珪是传主省称。“帥慶”指统帅庆州。充在此处是人名的一部分。')+
        btn('sample:0','载入讲义标法'));
    }
    if(s.tab==='edit')return top+duo(area('text',s.text,'输入短句 · 换句后标签归 O')+
      line(btn('sample:0','珪薦俞充帥慶')+btn('sample:1','北使過魏'))+
      hint('仅在此页练习。载入讲义例句会恢复示范标签。'),
      area('lex',s.lex,'构造词表 · 每行一个词和类型',5)+
      (bad.length?msg('请检查第 '+bad[0]+' 行，类型限人名、地名、官职。'):hint('按起点从左到右，优先取最长词。'))+
      line(btn('add','加入俞充')+btn('resetLex','恢复小词表')+btn('tab:match','看对照')));
    if(!s.text.trim())return top+line(msg('请先输入一句文字。')+btn('tab:edit','换材料'));
    const warning=errors.length?line(msg('第 '+(errors[0]+1)+' 字的 I 前缺同类开头，暂不计入。')+btn('locate:'+errors[0],'定位')):'';
    const a=at(s.char,chars.length), start=Math.floor(a/6)*6;
    if(s.tab==='match'){
      if(bad.length)return top+line(msg('词表第 '+bad[0]+' 行格式有误。')+btn('tab:edit','改词表'));
      const same=(x,y)=>x.start===y.start&&x.end===y.end&&x.type===y.type;
      const joined=[...new Set([...manual,...predictions].map(x=>x.start))].sort((a,b)=>a-b);
      const delta=predictions.filter(x=>!manual.some(y=>same(x,y))).length;
      const missing=manual.filter(x=>!predictions.some(y=>same(x,y))).length;
      const rows=joined.map(i=>{
        const m=manual.find(x=>x.start===i),h=predictions.find(x=>x.start===i);
        const cell=x=>x?btn('locate:'+i,span(x)):'<span>—</span>';
        return '<div class="pair '+(m&&h&&same(m,h)?'equal':'diff')+'">'+cell(m)+cell(h)+'</div>';
      });
      return top+warning+line(label('词表多出 '+delta+' 项 · 漏掉 '+missing+' 项，均以当前手标为准'))+
        '<div class="match"><div class="pair"><b>手标</b><b>词表 · 最长匹配</b></div>'+
        (rows.length?flip(s,Array.from({length:Math.ceil(rows.length/4)},(_,i)=>rows.slice(i*4,i*4+4).join(''))):hint('两边均未标出实体。'))+'</div>'+
        line(btn('add','加入俞充')+btn('tab:edit','改词表')+hint('点结果回到起字。位置从 0 起，右端不计。'));
    }
    const ch=chars.slice(start,start+6).map((c,j)=>btn('char:'+(j+start),'<b>'+esc(c)+'</b><span>'+esc(s.tags[j+start]||'O')+'</span>',j+start===a)).join('');
    const hits=manual.filter(r=>r.start<start+6&&r.end>start);
    const result=hits.map(r=>'<span>'+span(r)+'</span>').join('');
    return top+'<div class="glyphs choices">'+ch+'</div>'+
      (chars.length>6?pager('block',Math.floor(a/6),Math.ceil(chars.length/6)):'')+
      line(label('第 '+(a+1)+' 字')+tabs('tag',tags.map(t=>[t,t]),s.tags[a]))+warning+
      '<div class="segments">'+(result||'这一段暂未标出实体。')+'</div>'+
      line(hint('B 开头　I 接续　O 在实体外。位置从 0 起，右端不计。'));
  }

  // 只检查两份随课规则实际使用的关键字。顶层假值也必须经过类型判断。
  function check(schema,v,path='$',out=[]){
    const type=v===null?'null':Array.isArray(v)?'array':Number.isInteger(v)?'integer':typeof v;
    const allowed=[].concat(schema.type||[]);
    if(allowed.length&&!allowed.includes(type)){
      out.push(path+' 应为 '+allowed.join(' 或 ')+'，实为 '+type);
      return out;
    }
    if(schema.enum&&!schema.enum.includes(v))out.push(path+' 只能取 '+schema.enum.join('、'));
    if(type==='object'){
      for(const k of schema.required||[])if(!Object.hasOwn(v,k))out.push(path+' 缺少必填键 '+k);
      for(const [k,item] of Object.entries(schema.properties||{}))if(Object.hasOwn(v,k))check(item,v[k],path+'.'+k,out);
    }else if(type==='array'&&schema.items)v.forEach((x,i)=>check(schema.items,x,path+'['+i+']',out));
    return out;
  }
  const sampleA=JSON.stringify({persons:[{name:'王珪',aliases:['禹玉','岐國公','文恭'],native_place:'成都華陽',birth_year:1019,death_year:'不詳',offices:[{title:'參知政事',year:1071}]}]});
  const sampleB=JSON.stringify({mentions:[],events:[{who:'王珪',what:'卒於位',when_text:'五月',when_ce:null,where:null,evidence:'五月，卒於位，年六十七。',basis:'原文直接记载'}]});
  function shape(s,p){
    const top=nav(s,[['check','校验'],['forms','同一人'],['read','逐段读'],['cite','出处']]);
    if(s.tab==='cite')return top+quote(s,'buneman1997');
    if(s.tab==='forms'){
      const t=text(p),names=['禹玉','岐國公','文恭'].filter(n=>t.includes(n));
      if(names.length!==3)return top+msg('本传选段不全，无法核对称呼。');
      return top+duo(label(song+' · 节录')+
        src('王珪，字'+mark(names[0])+'，成都華陽人，後徙舒。……封'+mark(names[1])+'。五月，卒於位，年六十七。……諡曰'+mark(names[2])+'。')+
        hint('选段写了五月和享年。年份须另作考订。'),
        tabs('form',[['table','称呼表'],['tree','JSON 列表']],s.form)+
        (s.form==='tree'?code(JSON.stringify({name:'王珪',aliases:names}))+hint('同一条记录容纳三个值。只留字串会丢掉称呼类型。'):
          '<div class="judgment">'+names.map((n,i)=>'<div><b>王珪</b><span>'+['字','封爵','谥号'][i]+'</span><strong>'+n+'</strong></div>').join('')+'</div>'+hint('一人多名，一项一行。统计称呼时可以按类型分别计数。'))+hint('以上为固定示例，校验页可自行修改副本。'));
    }
    const isA=s.model==='A', sample=isA?s.json:s.jsonB;
    const control=tabs('model',[['A','A 人物'],['B','B 事件']],s.model);
    const schema=p?.teach?.extract?.['songshi_wanggui_excerpt__'+s.model]?.schema;
    if(!schema)return top+control+msg('未载入所选运行记录中的规则，暂不判定格式。');
    const rule=structuredClone(schema.schema||schema);
    if(isA&&s.nul){
      const props=rule.properties.persons.items.properties;
      for(const k of ['birth_year','death_year'])props[k].type=['integer','null'];
    }
    if(s.tab==='read')return top+control+duo(label(s.model+' 型 · 教学副本')+
      tabs('part',[['json','当前输入'],['rule','当前规则']],s.part)+
      hint(isA?'人物、称呼和任官放在同一条记录。':'分别记录提及和事件。判断依据须落在规定的三项之内。')+
      hint('仅检查 type、properties、required、enum、items。'),
      flip(s,chunks(s.part==='rule'?JSON.stringify(rule):sample,103).map(code)));
    let errors=[],data,parse=false;
    try{data=JSON.parse(sample);}catch{parse=true;errors.push('JSON 语法有误。请检查引号、逗号与括号。');}
    if(!parse)errors=check(rule,data);
    const options=isA?[['absent','删卒年'],['str','“不詳”'],['null','null'],['int','1085']]:
      [['enum','改成“猜测”'],['exact','直接记载']];
    return top+duo(line(control+btn('reset','恢复本型示例'))+
      area(isA?'json':'jsonB',sample,'教学构造 · 可直接改写',7)+
      hint(isA?'1019、1071、1085 是练习用规范值，须另查依据。':'示范只录一件事。公元年未定，仍保留原值“五月”。'),
      label(isA?'改第一人的卒年':'改第一件事的依据')+
      line(options.map(([v,t])=>btn('change:'+v,t)).join(''))+
      (isA?'<label class="toggle"><input type="checkbox" data-k="nul" '+(s.nul?'checked':'')+'> 生卒年允许 null</label>':'')+
      (s.alert?msg(s.alert):'')+
      (errors.length?label('发现 '+errors.length+' 处问题')+flip(s,errors.map(msg)):big('符合 schema')+
        hint('通过的是格式。原句是否支持这一行，还要逐项核对。'))+
      hint('缺键、空值和文字各有不同。逐段读可查完整输入和规则。'));
  }
  function changeField(s,v){
    const isA=s.model==='A',key=isA?'json':'jsonB';
    let obj;
    try{obj=JSON.parse(s[key]);}catch{}
    const rows=obj?.[isA?'persons':'events'], row=Array.isArray(rows)&&rows[0];
    if(!row||typeof row!=='object'||Array.isArray(row)){
      s.alert='找不到可修改的首条记录，已保留输入。';return;
    }
    if(!isA)row.basis=v==='enum'?'猜测':'原文直接记载';
    else if(v==='absent')delete row.death_year;
    else row.death_year={int:1085,str:'不詳',null:null}[v];
    s[key]=JSON.stringify(obj);
  }
  const pages=[
    [17,'presence-lab','时地关系','同篇提到的人，去过这里吗？',['时地关系','NIL 实体'],presence,
      'HIPE-2026-data v1.0 · 英文训练集 · CC BY-NC-SA 4.0。按同篇取对，不限同句。'],
    [18,'conflict-lab','系年','两处记载，能用换历解释吗？',['年号换算','判断等级'],conflict,
      '维基文库四库本《建炎以來繫年要錄》卷 169、170、175 与《續資治通鑑》卷六十八等录文，CC BY-SA 4.0。'],
    [19,'ner-stages','命名实体识别','同一句话，三种方法会错在哪里？',['命名实体识别','零样本识别','F1'],ner,
      '论文数字按各自评测条件阅读。预测由你填写，这里没有运行模型。'],
    [20,'bio-lab','BIO 标注','“充”字该接在哪个字后面？',['BIO 标注','命名实体识别'],bio,
      '《宋史》卷三一二 · 维基文库录文，CC BY-SA 4.0。词表为教学构造，结果按当前输入计算。'],
    [21,'shape-lab','结构化输出','卒年没写明，这一格怎么填？',['半结构化数据','JSON','JSON Schema'],shape,
      'A、B 两份规则取自本周保存的抽取记录。例句据《宋史》卷三一二，维基文库录文，CC BY-SA 4.0。']
  ];
  function restore(n,o){
    const base={offset:0,word:'',...o};
    if(n===17){
      const ex=['hipe','tsuneyo','songshi'].includes(o.ex)?o.ex:'hipe';
      return {tab:'proof',...base,ex,answers:o.answers||{[ex]:{at:o.at,isAt:o.isAt,why:o.why}}};
    }
    if(n===18)return {tab:o.side==='true'?'case':'year',cal:'jul',vol:0,point:1,post:0,detail:'posts',...base};
    if(n===19)return {tab:'try',st:0,paper:0,guesses:{[at(o.st,3)]:o.guess||''},shown:{},...base};
    if(n===20)return {tab:'tag',text:example,lex:lexicon,char:3,...base,tags:o.tags?[...o.tags]:[...original]};
    return {tab:'check',form:'table',part:'json',model:'A',json:sampleA,jsonB:sampleB,...base,nul:o.nul===true||o.nul==='true',alert:''};
  }
  class Lab extends HTMLElement{
    connectedCallback(){
      if(this.n)return;
      this.def=pages.find(r=>r[1]===this.localName);
      this.n=this.def[0];this.key='w7-d'+this.n;
      this.s=restore(this.n,store.get(this.key,{})||{});
      this.classList.add('folio','rec','extract');
      this.setAttribute('data-needs-pack','');
      this.addEventListener('click',e=>this.act(e.target.closest('[data-op]')));
      this.addEventListener('input',e=>this.update(e.target));
      this.addEventListener('keydown',e=>{
        if(e.isComposing||e.keyCode===229||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        const group=e.target.closest('.choices');
        if(!group)return;
        e.preventDefault();e.stopPropagation();
        const targets=[...group.querySelectorAll('button')];
        targets[(targets.indexOf(e.target)+targets.length+(e.key==='ArrowRight'?1:-1))%targets.length].click();
      });
      this.render();
    }
    save(){store.set(this.key,this.s);}
    packChanged(){this.render();}
    update(t){
      const s=this.s,k=t.dataset.k;
      if(!k)return;
      const v=t.type==='checkbox'?t.checked:t.value;
      if(k==='guess')keep(s,'guesses',s.st,v);
      else if(k==='why')keep(s,'answers',s.ex,{...s.answers[s.ex],why:v});
      else if(k==='text'&&s.text!==v){s.text=v;s.tags=[...v].map(()=>'O');s.char=0;}
      else s[k]=v;
      s.offset=0;s.alert='';this.save();
      if(!['guess','why','text'].includes(k))this.render();
    }
    act(b){
      if(!b)return;
      const s=this.s,op=b.dataset.op,[k,v]=op.split(':');
      if(k==='book')return glossary(s.word||words[this.n][0],b);
      if(k==='remove')return Pack.clear();
      if(k==='file')return b.parentElement.querySelector('input').click();
      if(k==='word')s.word=s.word===v?'':v;
      else{
        s.offset=0;s.alert='';
        if(k==='ex'){s.ex=v;s.tab='proof';}
        else if(k==='at'||k==='isAt')keep(s,'answers',s.ex,{...s.answers[s.ex],[k]:v});
        else if(k==='lookup'||k==='vol'){s.vol=+v;s.raw=false;s.tab='book';}
        else if(k==='st'){s.st=+v;s.paper=0;}
        else if(k==='raw'){
          s.raw=!s.raw;
          if(s.raw){
            const [vol,,needle]=volumes[at(s.vol,4)];
            const t=Pack.get().texts.xnyl[vol].lines[0];
            s.offset=volumeParts(t,needle).findIndex(x=>x.includes(needle));
          }
        }
        else if(k==='reveal')keep(s,'shown',s.st,!s.shown[s.st]);
        else if(k==='tag')s.tags[at(s.char,[...s.text].length)]=v;
        else if(k==='locate'){s.tab='tag';s.char=+v;}
        else if(k==='block')s.char=6*(+v);
        else if(k==='sample'){
          s.text=+v?'北使過魏':example;s.tags=+v?['O','O','O','O']:[...original];
          s.char=+v?0:3;s.tab='tag';
        }
        else if(k==='add'){if(!s.lex.split('\n').some(x=>x.trim().split(/\s+/)[0]==='俞充'))s.lex=(s.lex.trim()+'\n俞充 人名').trim();}
        else if(k==='resetLex')s.lex=lexicon;
        else if(k==='change')changeField(s,v);
        else if(k==='reset'){if(s.model==='A'){s.json=sampleA;s.nul=false;}else s.jsonB=sampleB;}
        else s[k]=v;
      }
      this.save();this.render();
      const all=[...this.querySelectorAll('[data-op]')];
      (all.find(x=>x.dataset.op===op)||all.find(x=>x.dataset.op==='char:'+s.char)||
       all.find(x=>x.dataset.op==='tab:'+s.tab))?.focus({preventScroll:true});
    }
    render(){
      const [n,,name,title,,body,source]=this.def,p=Pack.get();
      const credit=n===18&&p?.cbdb?'<div class="rec-credit">'+line(hint('China Biographical Database · CBDB BJ 20260602 · CC BY-NC-SA 4.0 · API 2026-10-28')+btn('remove','移除课堂包'))+'</div>':'';
      rerender(this,'<header class="op-heading">'+label('第七周　/　D'+n+'　·　'+name)+'<h1>'+title+'</h1></header>'+
        '<article class="op-work">'+body(this.s,p)+'</article>'+foot(n,this.s,source)+credit);
    }
  }
  for(const [n,tag,,,terms] of pages){
    words[n]=terms;register(tag,class extends Lab{});
  }
})();
