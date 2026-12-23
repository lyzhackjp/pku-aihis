/* 第七周导入与立目 · 候选，未经教师确认。沿用原页号、五组存储键和证据表。 */
(() => {
  'use strict';
  const {esc, store, register, DATA, rerender} = window.Deck;
  const {Pack, Evidence} = window.W7;
  const {cbdbPerson, arr} = window.W7L;
  const D01_CLAIMS = [
    ['籍贯：河南开封（即“开封府”）', 'none', '返回的籍贯是“蕭山”'],
    ['生年不详，卒年不详', 'yes', '返回中生卒年均为空'],
    ['“年寿约在之前”', 'yes', '照抄 YearsLivedApprox 字段“之前”'],
    ['大致在北宋中期', 'none', '返回的朝代是“清”'],
    ['在宋神宗时期担任宰相', 'none', '返回中无任官；这是提问里的话'],
    ['与王安石为同族，王安石的叔父辈；其子王安石', 'none', '返回的亲属只有直系祖先王茂生与妻蔡氏'],
    ['以上信息基于《宋史》及 CBDB', 'none', '工具只查了一次 CBDB，未查《宋史》'],
  ];
  const D03_SENT = [
    ['今日畠山尾州上洛云々、一万人計云々', { who: '畠山尾州', when: '永正五年六月十四日', where: '（京都）', what: '上洛，随兵约一万人', src: '『後法成寺尚通公記』卷三，六月十四日条' }],
    ['今日九州大樹入洛、於武衞在所令一見', { who: '九州大樹（据綱文推定为足利義尹）', when: '永正五年六月八日', where: '京都；观看者在武衞在所', what: '入洛；尚通在武衞在所观看', src: '『後法成寺尚通公記』卷三，六月八日条' }],
    ['前參議從四位下源義尹、四十三、六月八日入洛', { who: '源義尹（足利）', when: '六月八日', where: '（京都）', what: '入洛，时年四十三', src: '『公卿補任』卷四十五' }],
    ['細川民部少輔（高國）上洛、騎馬數百騎、一万人計云々', { who: '細川民部少輔（高國）', when: '六月七日', where: '（京都）', what: '上洛，骑马数百、约一万人', src: '『後法成寺尚通公記』卷三，六月七日条' }],
    ['次及晩大内左京大夫（義興）上洛云々、是も六七千人云々', { who: '大内左京大夫（義興）', when: '六月八日晚', where: '（京都）', what: '上洛，约六七千人', src: '『後法成寺尚通公記』卷三，六月八日条' }],
  ];
  const D03_KEYS = [['who', '谁'], ['when', '何时'], ['where', '何地'], ['what', '做了什么'], ['src', '据什么']];
  const D04_EXAMPLE = { q: '北宋宰执出身何地', split: true,
    fields: ['姓名与 CBDB 编号', '籍贯（史书所记）', '籍贯（今人推定）', '任宰执年份', '出处与位置'],
    uses: ['确认是哪一个人：同名者（如多位王珪）靠编号区分', '回答史家如何记述其出身：照录《宋史》本传原文', '回答今人据墓志等材料的推定：与史书所记分栏，并写推定理由', '限定统计范围：只计任宰执者，年份写公元并注明换算依据', '每一格都能回到原文：书名、卷、页（说明页码体系）'] };

  const terms = DATA.glossary.categories.flatMap(c => c.terms);
  const words = [['条目重构','证据表'],['规范档','JSON'],['綱文','实体链接'],['条目重构','factoid'],['证据表','判断等级']];
  const captions = ['条目重构、实体识别与结构化输出','同叫王珪，就能认定是同一个人吗？','这一页，哪些话出自编者？','“谁”这一格，照录还是推定？','一栏“籍贯”够用吗？'];
  const keys = ['hero-cover7','cbdb-query-lab','dnsr-page','split-lab','field-lab'];
  const defaults = [
    {step:0},
    {q:'json',guess:'',part:'record',reveal:false},
    {z:'kobun',line:0,zoom:false},
    {i:0,f:{},show:false,form:0},
    {q:D04_EXAMPLE.q,fields:['姓名','籍贯','任宰执年份','',''],uses:['','','','',''],split:false,view:'write',row:1}
  ];
  const deck = () => document.querySelector('deck-container');
  const btn = (op,label,on,extra='') => `<button type="button" data-op="${esc(op)}" ${on == null?'':`aria-pressed="${!!on}"`} ${extra}>${label}</button>`;
  const tabs = (k,opts,cur) => `<div class="choices" role="group">${opts.map(([v,t])=>btn(k+':'+v,t,String(cur)===String(v),`data-set="${k}:${v}"`)).join('')}</div>`;
  const hint = t => `<p class="op-hint">${t}</p>`;
  const label = t => `<div class="op-label">${t}</div>`;
  const mark = t => esc(t).replace(/（[^（）]+）/gu, x=>`<mark>${x}</mark>`);
  const loc = '『大日本史料』第九編之一 · 本文第 1 页 · PDF 页序 29';
  const cite = 'CBDB BJ 20260602 · CC BY-NC-SA 4.0';
  const at = (n,len) => Number.isInteger(+n) && +n >= 0 && +n < len ? +n : 0;
  function chunks(t,n=88) {
    const a = Array.from(String(t??''));
    const result = [];
    for(let i=0;i<a.length;i+=n) result.push(a.slice(i,i+n).join(''));
    return result.length ? result : ['无'];
  }
  function pager(op,n,total) {
    return total<2?'':`<div class="op-line">${btn(op+':'+((n+total-1)%total),'上一段')}<b>${n+1} / ${total}</b>${btn(op+':'+((n+1)%total),'下一段')}</div>`;
  }
  function readParts(list,s,key='offset') {
    const i = at(s[key],list.length);
    return `<div class="op-part">${list[i]}</div>${pager(key,i,list.length)}`;
  }
  function pages(t,s,n) {
    return readParts(chunks(t,n).map(x=>`<p class="op-raw">${esc(x)}</p>`),s);
  }
  function glossary(start,origin) {
    const dialog = document.createElement('dialog');
    dialog.className='w7-dictionary';
    dialog.setAttribute('aria-label','第七周概念表');
    document.body.append(dialog);
    let i = Math.max(0,terms.findIndex(t=>t.term===start)), part=0;
    const titles = {alias:'别名',where:'讲义位置',problem:'问题',classroom:'课堂例子',confusion:'易混之处',history:'史学用途'};
    function draw(focus) {
      const t=terms[i];
      const sections=[['释义',t.definition],...(t.term==='factoid'?[['King’s College London · What is Factoid Prosopography all about?', 'A factoid is a spot in a source that says something about a person or persons. 教学转述：史料中谈到一个人或几个人的一处地方。']]:[]),...t.paragraphs.map(v=>['详解',v]),...Object.entries(t.fields).map(([k,v])=>[titles[k]||k,v])];
      const bits=sections.filter(([,v])=>v).flatMap(([name,v])=>chunks(v,120).map(x=>[name,x]));
      part=at(part,bits.length);
      dialog.innerHTML=`<div class="op-line"><b>第七周 · 概念表</b>${btn('close','返回原页')}</div>
        <select aria-label="查阅词条">${terms.map((r,j)=>`<option value="${j}" ${j===i?'selected':''}>${esc(r.term)}</option>`).join('')}</select>
        <div>${label(esc(t.fields.where)+'　/　'+bits[part][0])}<h2>${esc(t.term)}</h2><p>${esc(bits[part][1])}</p></div>
        ${pager('read',part,bits.length)}
        <div class="op-line">${btn('prev','上一词')}${btn('first','首见 '+esc(t.first_slide))}${btn('next','下一词')}</div>`;
      (dialog.querySelector(focus||'select')||dialog.querySelector('select')).focus();
    }
    dialog.onchange=e=>{i=+e.target.value;part=0;draw();};
    dialog.onclick=e=>{
      const op=e.target.closest('button')?.dataset.op;
      if(!op) return;
      if(op==='first'||op==='close') {
        dialog.close();
        if(op==='first') deck().go(terms[i].first_slide);
        return;
      }
      if(op.startsWith('read:')) {
        const forward=(+op.slice(5)===part+1 || +op.slice(5)===0 && part>1);
        part=+op.slice(5);
        draw(forward?'.op-line button[data-op^="read"]:last-child':'button[data-op^="read"]');
      } else {
        i=(i+(op==='prev'?-1:1)+terms.length)%terms.length;
        part=0;draw(`[data-op="${op}"]`);
      }
    };
    dialog.onclose=()=>{dialog.remove();if(origin.isConnected)origin.focus({preventScroll:true});};
    draw();dialog.showModal();
  }
  function foot(n,s,source) {
    const names=words[n], term=terms.find(t=>t.term===s.word&&names.includes(t.term));
    return `<footer class="op-foot"><div class="op-line">${names.map(t=>btn('word:'+t,t,t===term?.term)).join('')}${btn('book',term?'完整词条':'查概念')}</div>
      <div aria-live="polite">${esc(term?.definition||source||[
        '『後法成寺尚通公記』卷三 · 永正五年六月十四日条，节录略去编者括注。',
        '按名与按编号 · 课堂导入后查看 2026 年 10 月 28 日的查询与智能体记录。',
        '1928 年本 · NDL 3450611 · 本文第 1 页，PDF 页序 29。目验转录，仍须对照页影。',
        '『大日本史料』第九編之一 · 本文第 1 页，PDF 页序 29。参照为教学拟答。',
        '《宋史》卷三一二《王珪传》· 维基文库录文。数据库编者注限课堂导入。'
      ][n])}</div></footer>`;
  }

  // 封面保留原有四个节次入口，同时读回贯穿页对应材料的完成标记。
  const route=[
    ['拆得开','立目','D02',['entry'],'原文称呼','畠山尾州','把称呼和动作拆开，保留原来的写法。'],
    ['认得准','辨名','D07',['name','link'],'推定所指','畠山尚順','编者在“尾州”旁注“尚順”。推定要另记依据。'],
    ['对得上','系年','D14',['date'],'“今日”所指','六月十四日','读日记的条首。綱文记六月八日，两处日期不能互换。'],
    ['查得回','抽取与勘误','D19',['extract','check'],'回到证据','本文第 1 页','『大日本史料』第九編之一，PDF 页序 29。查括注与正文的位置。']
  ];
  function cover(s) {
    const i=at(s.step,4),r=route[i],th=store.get('w7-d30',{});
    const mat=th.mat||'dnsr';
    return `<div class="op-cover"><h1>表中的一行，<br>凭什么代替史料中的那句话？</h1>
      <div class="op-path">${route.map(([name,,id,stages],j)=>{
        const count=stages.filter(k=>th.done?.[mat+':'+k]).length;
        return btn('step:'+j,`<small>0${j+1}　${count}/${stages.length}</small>${name}`,i===j);
      }).join('')}</div>
      <div class="op-duo"><div>${label('日记节录')}<p class="op-quote">${['今日<mark>畠山尾州</mark>上洛云々','今日<mark>畠山尾州</mark>上洛云々','<mark>今日</mark>畠山尾州上洛云々','今日畠山尾州上洛云々'][i]}</p></div>
      <div>${label(r[4])}<strong class="op-quote">${r[5]}</strong>${hint(r[6])}</div></div>
      <div class="op-line">${btn('go:'+r[2],r[2]+' '+r[1]+' ↗')}${btn('stage','进入贯穿练习')}${hint('已记录阶段 / 总阶段 · '+({dnsr:'大日本史料',songshi:'王珪传',mine:'我的材料'}[mat]||'当前材料'))}</div></div>`;
  }


  const queries = [['html','按名网页'],['json','按名 JSON'],['1845','编号 1845'],['33013','编号 33013']];
  const packInput = `<div class="pack-gate op-line">${btn('file','导入课堂包')}<input type="file" hidden accept=".json,application/json" data-pack-file><span role="alert" class="pack-err" hidden></span></div>`;
  function query(s,p) {
    const q=s.q, web=q==='html', name=q==='json', c=p?.cbdb, run=p?.runs?.d01_agent;
    const header=tabs('q',queries,q);
    const guess=`<label class="op-field">预测智能体的回答<input data-k="guess" placeholder="会先核对朝代吗？" value="${esc(s.guess)}"></label>`;
    const param=web?'name=王珪':name?'name=王珪&o=json':`id=${q}&o=json`;
    if (!c || !run) {
      return header+`<div class="op-duo"><section>${label('查询条件 · 示意')}<h2>${web||name?'王珪':'编号 '+q}</h2>
        <p class="op-code">${esc(param)}</p>${hint(web?'按名看网页列表，先数同名者。':name?'程序按名取回数据。只得到一条时，怎样核实身份？':'按编号取回指定记录。先说明为什么选这个编号。')}</section>
        <section>${label('未导入 · 暂无返回记录')}${guess}
        ${hint('需要按名网页、JSON、两份编号记录和工具日志。可先切换查询条件，写下预测。')}${packInput}</section></div>`;
    }
    const raw=web?c.name_query.html_list:name?c.name_query.json:c.persons[q];
    const person=web?null:cbdbPerson(raw), b=person?.BasicInfo;
    const request=`${esc(c.api)}?${esc(param)} · ${esc(c.queried)}`;
    const modes=[['record','读返回'],['raw','查原文'],['url','出处']];
    if(name) modes.push(['run','核回答']);
    const part=modes.some(([k])=>k===s.part)?s.part:'record';
    let body;
    if(part==='url') {
      body=readParts([request, 'China Biographical Database（中國歷代人物傳記資料庫） · '+cite,
        '2026-10-28 · CBDB API 预取 · https://creativecommons.org/licenses/by-nc-sa/4.0/'].map(x=>`<p class="op-raw">${x}</p>`),s);
    } else if(part==='raw') {
      if(web) {
        const groups=[];
        for(let i=0;i<raw.length;i+=6) groups.push(`<div class="op-list">${raw.slice(i,i+6).map((x,j)=>`<p>${i+j+1}　${esc(x.label)} · ${esc(x.id)}</p>`).join('')}</div>`);
        body=readParts(groups,s);
      } else body=pages(JSON.stringify(raw),s,116);
    } else if(part==='run') {
      const call=run.steps[0].tool_calls[0], step=run.steps[0];
      const logs=[
        ['提问',run.user],['第 1 轮 · '+step.seconds+' 秒',call.call.name+'('+JSON.stringify(call.call.arguments)+') · '+call.response_chars+' 字符'],
        ['运行环境',run.model.file+' · '+run.model.runtime+' · 温度 0 · '+run.date+' · '+run.total_seconds+' 秒'],
        ['工具',run.tool_mode],['最终回答',run.final_answer]
      ];
      const reads=logs.flatMap(([k,v])=>chunks(v,96).map(t=>label(esc(k))+`<p class="op-raw">${esc(t)}</p>`));
      const checks=D01_CLAIMS.map(([claim,y,reason])=>`<div class="op-duo"><div>${label('最终回答 · 说法摘述')}<h3>${esc(claim)}</h3></div><div>${label('对照按名 JSON · '+(y==='yes'?'有据':'无据'))}<h3>${esc(reason)}</h3></div></div>`);
      body=`<div>${tabs('log',[['audit','七处核对'],['full','完整记录']],s.log||'audit')}
        ${readParts(s.log==='full'?reads:checks,s)}${hint('工具回放 84.8 秒 · 接口预取。初次请求返回 403。与另一次直连摘要分开。')}</div>`;
    } else if(web) {
      const count=raw.filter(x=>x.label==='王珪').length;
      body=`<div class="op-duo"><div>${label('同名条目')}<h2>${count} 条“王珪”</h2></div><div>${label('其余条目')}<h2>另 ${raw.length-count} 条</h2>${hint('亲属另列。点“查原文”按编号核对列表。')}</div></div>`;
    } else {
      const v=x=>x&&x!=='0'?esc(x):'无';
      const aliases=arr(person.PersonAliases,'Alias').map(a=>a.AliasName+'（'+a.AliasType+'）').join('、');
      const fields=`${label('编号 '+esc(b.PersonId)+' · '+esc(b.ChName))}<h2>${v(b.Dynasty)} · ${v(b.IndexAddr)}</h2>
        ${hint(`指数地址　/　生卒 ${v(b.YearBirth)} — ${v(b.YearDeath)}`)}
        ${hint(`别名 ${arr(person.PersonAliases,'Alias').length} · 任官 ${arr(person.PersonPostings,'Posting').length} · 亲属 ${arr(person.PersonKinshipInfo,'Kinship').length}`)}`;
      body=`<div class="op-duo"><section>${fields}</section><section>${name?guess+btn('part:run','展开实际运行记录',null,'data-set="reveal:1"'):label('别名及类型')+pages(aliases||'无',s,52)}</section></div>`;
    }
    return header+tabs('part',modes,part)+`<div class="op-read">${body}</div>`;
  }

  // 坐标据公开页影的 1201 × 1600 像素参照系。区分原栏、旁注和上栏。
  const areas={
    kobun:[[810,404,99,995]],
    shiryo:[[426,424,384,971]],
    kakko:[[794,891,21,42],[748,1188,19,45],[698,1126,21,75],[652,980,23,102],
           [650,1283,22,72],[602,484,21,41],[553,479,20,41],[504,773,20,42]],
    midashi:[[409,295,350,93]]
  };
  const zones=[['kobun','綱文'],['shiryo','史料'],['kakko','小字括注'],['midashi','上栏見出']];
  const glosses=[['源義尹','足利'],['細川民部少輔','高國'],['右馬助','細川政賢'],['武衞','構内本光院'],['鷹司前關白父子','政平・兼輔'],['一條','冬良'],['大内左京大夫','義興'],['畠山尾州','尚順']];
  const focusLines=[[475,608,60,562],[612,621,69,465],[757,663,60,578],[718,1121,57,262],[527,444,53,826]];
  const sourceLine=[5,4,2,3,4];
  function scan(url,z,box,line=null,zoom=false) {
    if(!/^data:image\/(jpeg|png);base64,/.test(url||'')) return hint('页影未载入，可按馆藏号回查。');
    const interactive=line!==null;
    const hotspots=Object.entries(areas).flatMap(([k,rects])=>rects.map(([x,y,w,h],i)=>{
      const gloss=k==='kakko';
      const selected=z===k&&(!gloss||i===at(line,glosses.length));
      const action=gloss?'gloss:'+i:'z:'+k;
      const title=gloss?`括注 ${i+1} · ${glosses[i].join(' · ')}`:zones.find(([v])=>v===k)[1]+'区';
      const attrs=interactive?`role="button" tabindex="${!zoom||selected?0:-1}" aria-label="${title}" aria-pressed="${selected}" data-op="${action}"`:'';
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${selected?'selected':''}" ${attrs}><title>${title}</title></rect>`;
    })).join('');
    return `<svg role="${interactive?'group':'img'}" aria-label="本文第 1 页${interactive?'，用标签和前后段按钮也可换区':'，练习句所在栏'}" viewBox="${box.join(' ')}" xmlns="http://www.w3.org/2000/svg">
      <image width="1201" height="1600" href="${esc(url)}"/>
      ${hotspots}</svg>`;
  }
  const archive='https://dl.ndl.go.jp/pid/3450611/1/29';
  const refText=p=>p?.teach?.reference?.['dnsr_9-1_p1_reference']||p?.texts?.dnsr_p1_excerpt?.text;
  function plate(s,p) {
    const z=s.z, ref=refText(p);
    if(!ref) return hint('随课件的参照转录未载入，请重载或回查 NDL 3450611。')+`<a target="_blank" rel="noopener" href="${archive}">馆藏页影 ↗</a>`;
    const lines=ref.trim().split('\n');
    let pieces=[], box=areas[z][0], title='';
    if(z==='kobun') {
      title='编者概述 · 六月八日';
      pieces=[`<p class="op-source">${esc(lines.find(x=>x.includes('前將軍')))}</p>${hint('教学转述 · 前将军足利义尹从和泉堺出发，当日进入京都，大内义兴等随行。')}`];
    } else if(z==='shiryo') {
      title='所据史料 · 参照转录';
      pieces=lines.slice(2).flatMap((line,i)=>chunks(line,65).map(v=>`${label(i===0?'公卿補任 · 卷四十五':'後法成寺尚通公記 · 卷三')}<p class="op-source">${mark(v)}</p>`));
      box=[425,420,387,990];
    } else if(z==='kakko') {
      title='称呼旁的小字是谁加的？';
      pieces=glosses.map(([a,b],i)=>`<p class="op-quote">${a} <mark>（${b}）</mark></p>${hint(i===3?'“武衞”旁注地点。':'编者补出所指，照录称呼时应区分两层。')}${hint('“九州大樹”旁没有姓名括注。')}`);
      box=areas.kakko[at(s.line,pieces.length)];
    } else {
      title='上栏索引 · 摘录五条';
      pieces=[`<p class="op-source">細川高國上洛ス從兵一萬人計<br>近衞尚通鷹司政平等見物ス<br>大内義興入洛ス<br>畠山尚順上洛ス<br>尚順出仕ス</p>`,
        `${label('凡例 · PDF 页序 6')}<p>檢索ノ便宜マデニ、人名、地名、物名、事項等ヲ摘出スルニ止マル、之ヲ以テ萬般ヲ盡シタルニアラズ、又取捨ノ意ヲ示シタルニアラズ</p>${hint('教学转述 · 仅供检索，未求穷尽，也不表示取舍。')}`];
    }
    const [x,y,w,h]=box;
    const view=s.zoom?[x-40,y-30,w+80,h+60]:[280,87,914,1430];
    return tabs('z',zones,z)+`<div class="op-plate"><section>${scan(p?.images?.dnsr_p1?.dataUrl,z,view,s.line,s.zoom)}
      <div class="op-line">${btn('zoom',s.zoom?'看全页':'放大选区',s.zoom)}<a href="${archive}" target="_blank" rel="noopener">NDL ↗</a></div></section>
      <section>${label('『大日本史料』第九編之一')}<h3>${title}</h3>${readParts(pieces,s,'line')}</section></div>`;
  }


  const originalNames=['畠山尾州','九州大樹','源義尹','細川民部少輔','大内左京大夫'];
  const splitValue=(s,k)=>String(s.f[s.i+':'+k]||'');
  function submission(s) {
    const [text,ref]=D03_SENT[s.i];
    const fields=Object.fromEntries(D03_KEYS.map(([k])=>[k,splitValue(s,k).trim()]));
    const missing=D03_KEYS.filter(([k])=>!fields[k]).map(([,l])=>l);
    if(missing.length) return {error:'请补写'+missing.join('、')+'。无法确定可写“未见”。'};
    return {row:{text,loc:loc+' · '+ref.src,orig:originalNames[s.i],norm:'',kind:'不确定',
      reason:'D03 学生拟答，身份待辨。'+D03_KEYS.map(([k,l])=>l+'＝'+fields[k]).join(' / '),
      locsrc:'人工标出',who:'',entry:{page:'D03',sentence:+s.i+1,fields}}};
  }
  function send(s) {
    const {error,row}=submission(s);
    if(error)return error;
    const rows=Evidence.rows('dnsr');
    if(rows.some(r=>r.entry?.page==='D03'&&r.text===row.text&&r.reason===row.reason))return '这份拟答已在表中，未重复添加。';
    rows.push(row);
    Evidence.save('dnsr',rows);
    if(Evidence.rows('dnsr').at(-1)?.reason!==row.reason)return '本机未能保存，请先保留拟答。';
    const th=document.querySelector('through-workbench');
    if(th?.s) {
      th.s.done['dnsr:entry']=true;
      th.save();
    }
    return `已送入《大日本史料》表第 ${rows.length} 行。身份待辨。`;
  }
  function split(s,p,msg) {
    const i=+s.i, [sent,ans]=D03_SENT[i], v=k=>splitValue(s,k);
    const choices=tabs('i',D03_SENT.map((_,i)=>[i,'句 '+(i+1)]),i);
    const sources=`<div class="op-line op-evidence"><p class="op-source">${mark(sent)}</p>${btn('image',s.image?'回到拟答':'核页影',s.image)}</div>`;
    if(s.image) {
      const [x,y,w,h]=focusLines[i];
      const line=refText(p)?.split('\n')[sourceLine[i]];
      return choices+sources+`<div class="op-plate"><section>${scan(p?.images?.dnsr_p1?.dataUrl,'shiryo',[x-42,y-12,w+84,h+24])}</section>
        <section>${label(esc(ans.src))}${readParts(chunks(line||'尚无对照转录',65).map(x=>`<p class="op-source">${mark(x)}</p>`),s)}
        ${hint('绿底为旁注等括注。练习句一至三略去编者补注。')}</section></div>`;
    }
    const fields=D03_KEYS.map(([k,l])=>`<label>${l}<input data-f="${k}" value="${esc(v(k))}" placeholder="待填"></label>`).join('');
    let side;
    if(s.show) {
      side=`${label('教学参照 · 与拟答对读')}<dl>${D03_KEYS.map(([k,l])=>`<dt>${l}</dt><dd>${esc(ans[k])}</dd>`).join('')}</dl>
        ${hint(i===0?'照录“畠山尾州”。“畠山尚順”是据括注作的推定。':i===1?'“九州大樹”所指据綱文互证，日记旁未注姓名。':'括号内须核对编者旁注或上下文。')}`;
    } else {
      const formats=[
        ['綱文','以事件为中心。编者立目，下面排列所据史料。'],
        ['factoid','以史料中的一处为中心。每条断言都回到该处。'],
        ['CBDB','以人物为中心。人物的每一项属性另记出处与编者判断。']
      ];
      side=tabs('form',formats.map(([t],i)=>[i,t]),s.form)+`<div class="op-answer" aria-live="polite"></div>${hint(formats[s.form][1])}`;
    }
    return choices+sources+`<div class="op-duo op-split"><section class="op-fields">${fields}</section><section>${side}</section></div>
      <div class="op-line">${btn('show',s.show?'看三种条目':'对照参照',s.show,`data-set="show:${s.show?'':'1'}"`)}${btn('send','送入证据表')}${btn('table','查 D05')}${btn('through','查 D30')}</div>
      <div class="op-msg" role="status">${esc(msg||'照存练习句。五项拟答写入理由，所指待辨。')}</div>`;
  }
  function answer(el,s) {
    const box=el.querySelector('.op-answer');
    if(!box)return;
    const [a,b,c,d,e]=D03_KEYS.map(([k,l])=>splitValue(s,k).trim()||'〔'+l+'〕');
    const lines=[`${b} · ${a} · ${c} · ${d}`,`${e} 记载，${a} · ${d}`,`${a}　/　${d}　/　${b} · ${c}`];
    box.innerHTML=pages(s.form===1?lines[1]:lines[s.form]+'\n据 '+e,s,58);
  }
  function fieldCount(s) {
    return s.fields.filter((f,i)=>f.trim()&&s.uses[i].trim()).length;
  }
  function purpose(el,s) {
    const tally=el.querySelector('[data-tally]');
    if(!tally)return;
    tally.textContent=fieldCount(s)+' / 5 项有用途';
    el.querySelectorAll('[data-row]').forEach((r,i)=>{
      r.classList.toggle('unused',!(s.fields[i].trim()&&s.uses[i].trim()));
    });
    const f=s.fields[s.row].trim(),u=s.uses[s.row].trim();
    const text=f?f+' · '+(u||'尚未说明要据此判断什么。'):'这一行还缺字段名。';
    el.querySelector('[data-purpose]').innerHTML=pages(text,s,62);
  }
  function fields(s,p) {
    const nav=tabs('view',[['write','设计字段'],['compare','王珪籍贯'],['quote','读原句']],s.view);
    if(s.view==='quote') return nav+`<div class="op-duo"><div>${label('Agustín Cosovschi · 引言')}<p class="op-source" lang="en">On the contrary, data is the product of interpretation and transformation.</p></div>
      <div><h3>恰恰相反，数据是解释与转换的产物。</h3>${hint('教学转述 · From Sources to Data，Silvia Stoyanova 英译，Programming Historian，DOI 10.46430/phen0130。')}</div></div>`;
    if(s.view==='compare') {
      const b=cbdbPerson(p?.cbdb?.persons?.['1845'])?.BasicInfo;
      const note=String(b?.Notes||'').replace(/\x7f/g,'');
      const primary=p?.texts?.songshi_wanggui_excerpt?.text?.split('。')[0];
      const address=String(b?.IndexAddr||'').trim();
      const recorded=primary?.match(/成都華陽人，後徙舒/)?.[0];
      const explanation=note?'编者据墓志。曾祖葬河南，户籍转舒州，王珪葬开封东明。':'缺编者注';
      const single=recorded?'成都華陽？舒？':'缺录文。';
      const cells=s.split?[
        ['史书所记籍贯',recorded||'缺录文'],
        ['今人推定籍贯',address||'未导入'],
        ['推定理由',explanation]
      ]:[['籍贯',single+(address?address+'？':'推定地未导入')]];
      const row=`<table class="op-register" aria-label="王珪的记录" aria-live="polite">
        <thead><tr>${cells.map(([name])=>`<th scope="col">${name}</th>`).join('')}</tr></thead>
        <tbody><tr>${cells.map(([,value])=>`<td>${esc(value)}</td>`).join('')}</tr></tbody></table>`;
      let compare=`<section>${label('《宋史》卷三一二 · 录文')}<p class="op-source">${primary?esc(primary)+'。':'录文缺失，请重载公开包。'}</p></section>
        <section>${label('CBDB · 1845 · 指数地址')}<p class="op-source">${esc(address||'未导入')}</p>
        ${note?btn('notes','核编者注'):packInput}</section>`;
      if(s.notes&&note) compare=`<section>${label('CBDB 1845 · Notes')}${pages(note,s,110)}</section>
        <section>${label('教学转述 · 据编者注')}<p>曾祖葬河南，户籍转舒州。王珪本人葬开封东明。编者据此处理家族迁徙。</p>${btn('notes','返回对照')}</section>`;
      return nav+`<div class="op-duo">${compare}</div>${s.notes&&note?'':row+splitControl(s)}`;
    }
    const rows=s.fields.map((f,i)=>`<div data-row="${i}">${btn('row:'+i,String(i+1),i===+s.row,`aria-label="看第 ${i+1} 项"`)}
       <input data-arr="fields" data-fi="${i}" aria-label="字段 ${i+1}" placeholder="字段 ${i+1}" value="${esc(f)}">
       <input data-arr="uses" data-fi="${i}" aria-label="用途 ${i+1}" placeholder="用来判断什么？" value="${esc(s.uses[i])}"></div>`).join('');
    return nav+`<label class="op-question">研究问题<input data-k="q" value="${esc(s.q)}"></label>
      <div class="op-duo op-editor"><div class="op-rows">${rows}</div><section>${label('<span data-tally></span> · 选行看用途')}<div data-purpose></div>
      <div class="op-line">${btn('example','填入示例',null,'data-fx="example"')}${btn('clear','清空字段',null,'data-fx="clear"')}${s.undo?btn('undo','撤销'):''}</div></section></div>
      ${splitControl(s)}`;
  }
  function splitControl(s) {
    const split=s.view==='compare'&&s.split;
    return `<div class="op-line">${btn('split',split?'合成一栏':'拆成两栏',null,`data-set="split:${split?'':'1'}"`)}${hint(split?'“後徙舒”能作为籍贯统计吗？':'王珪 · 籍贯如何填？')}</div>`;
  }


  const renderers=[cover,query,plate,split,fields];
  function restore(n,old) {
    const s=Object.assign(structuredClone(defaults[n]),old);
    s.offset=at(s.offset,1000000);
    if(n===1) {
      if(!queries.some(([v])=>v===s.q))s.q='json';
      if(old?.reveal&&!old.part)s.part='run';
    }
    if(n===2&&!Object.hasOwn(areas,s.z))s.z='kobun';
    if(n===3) {
      s.i=at(s.i,5);s.form=at(s.form,3);
      if(!s.f||typeof s.f!=='object')s.f={};
    }
    if(n===4) {
      s.row=at(s.row,5);
      for(const key of ['fields','uses'])s[key]=Array.from({length:5},(_,i)=>String(s[key]?.[i]??''));
      if(!old?.view&&s.split)s.view='compare';
    }
    return s;
  }
  function through(stage,table=false) {
    const th=document.querySelector('through-workbench');
    if(!th?.s)return;
    Object.assign(th.s,{stage,tab:table?'table':'work'});
    if(table)th.s.mat='dnsr';
    th.save();
    deck().toggleEntry('through','D30');
  }
  class Opening extends HTMLElement {
    connectedCallback() {
      if(this.started)return;
      this.started=true;
      this.n=keys.indexOf(this.localName);
      this.key='w7-d0'+this.n;
      this.s=restore(this.n,store.get(this.key,{}));
      this.classList.add('folio');
      this.setAttribute('data-onshow','');
      this.setAttribute('data-needs-pack','');
      this.addEventListener('click',e=>{
        const b=e.target.closest('[data-op]');
        if(b)this.act(b);
      });
      this.addEventListener('keydown',e=>{
        if(e.isComposing||e.keyCode===229)return;
        if(e.target.matches?.('rect[data-op]')&&['Enter',' '].includes(e.key)){
          e.stopPropagation();e.preventDefault();this.act(e.target);return;
        }
        const group=e.target.closest('.choices,.op-path');
        if(group&&['ArrowLeft','ArrowRight'].includes(e.key)){
          e.stopPropagation(); e.preventDefault();
          const list=[...group.querySelectorAll('button')];
          const i=list.indexOf(e.target);
          const next=list[(i+list.length+(e.key==='ArrowLeft'?-1:1))%list.length];
          next.focus();next.click();
        }
      });
      this.addEventListener('input',e=>{
        const a=e.target.dataset,s=this.s;
        if(a.k)s[a.k]=e.target.value;
        else if(a.f) {
          s.f[s.i+':'+a.f]=e.target.value;
          s.offset=0;
          this.msg='';
          this.querySelector('.op-msg').textContent='拟答已变更，原有证据行保持不变。';
          answer(this,s);
        } else if(a.arr) {
          s[a.arr][+a.fi]=e.target.value;
          s.row=+a.fi;s.offset=0;
          this.querySelectorAll('[data-row] button').forEach((b,i)=>b.setAttribute('aria-pressed',i===s.row));
          purpose(this,s);
        } else return;
        this.save();
      });
      this.render();
    }
    save(){store.set(this.key,this.s);}
    onShow(){if(this.n===0)this.render();}
    packChanged(){if(this.n!==0)this.render();}
    act(b) {
      const [k,v]=b.dataset.op.split(':'),s=this.s;
      if(k==='book')return glossary(s.word||words[this.n][0],b);
      if(k==='remove')return Pack.clear();
      if(k==='file')return b.parentElement.querySelector('input').click();
      if(k==='go')return deck().go(v);
      if(k==='stage')return through(route[at(s.step,4)][3][0]);
      if(k==='through')return through('entry',true);
      if(k==='table'){
        const table=document.querySelector('[slide-id="D05"] evidence-table');
        table.mat='dnsr';store.set('w7-mat','dnsr');table.render();
        return deck().go('D05');
      }
      if(k==='word'){
        s.word=s.word===v?'':v;
        this.querySelector('.op-foot').outerHTML=foot(this.n,s);
      } else {
        if(!['line','offset','zoom','show','send'].includes(k))s.offset=0;
        if(k==='send')this.msg=send(s);
        else if(k==='z'){s.z=v;s.line=0;}
        else if(k==='gloss'){s.z='kakko';s.line=at(v,glosses.length);}
        else if(k==='q'){s.q=v;s.part='record';s.log='audit';s.reveal=false;}
        else if(k==='part'){s.part=v;s.reveal=v==='run';s.log='audit';}
        else if(k==='i'){s.i=+v;s.show=false;this.msg='';}
        else if(k==='view'){s.view=v;s.notes=false;}
        else if(k==='split'){s.split=s.view!=='compare'||!s.split;s.view='compare';s.notes=false;}
        else if(k==='example'||k==='clear'){
          s.undo={q:s.q,fields:s.fields,uses:s.uses,split:s.split};
          if(k==='example')Object.assign(s,structuredClone(D04_EXAMPLE));
          else {s.fields=Array(5).fill('');s.uses=Array(5).fill('');s.split=false;}
        }
        else if(k==='undo'){Object.assign(s,s.undo);delete s.undo;}
        else if(['image','zoom','show','notes'].includes(k))s[k]=!s[k];
        else if(['step','form','row','offset','line'].includes(k))s[k]=+v;
        else if(k==='log')s.log=v;
        this.render();
      }
      this.save();
      const dest=(k==='gloss'&&this.querySelector('button[data-op="z:kakko"]'))
        || [...this.querySelectorAll('button[data-op]')].find(x=>x.dataset.op===b.dataset.op)
        || [...this.querySelectorAll('button[data-op]')].find(x=>x.dataset.op.split(':')[0]===k&&x.textContent===b.textContent)
        || this.querySelector('button[aria-pressed=true]');
      dest?.focus({preventScroll:true});
    }
    render() {
      if(!this.started)return;
      const n=this.n,p=Pack.get(),s=this.s;
      const mode=['导入','查询与回放','版面细读','拆成五项','设计字段'][n];
      const withPack=(n===1||n===4)&&p?.cbdb;
      const html=`<header class="op-heading">${label('第七周　/　D0'+n+'　·　'+mode)}
        <${n?'h1':'h2'}>${captions[n]}</${n?'h1':'h2'}></header>
        <article class="op-work">${renderers[n](s,p,this.msg)}</article>${foot(n,s)}
        ${withPack?'<div class="op-line op-license">'+hint(cite)+btn('remove','移除课堂包')+'</div>':''}`;
      rerender(this,html);
      if(n===3)answer(this,s);
      if(n===4)purpose(this,s);
    }
  }
  window.W7Folio={btn,tabs,hint,label,at,chunks,pager,glossary,words,foot,packInput,deck};
  for(const tag of keys)register(tag,class extends Opening {});
  document.addEventListener('click',e=>{
    const link=e.target.closest('[data-entry="concepts"]');
    const here=document.querySelector('deck-slide.current .folio');
    if(here&&link&&here.n!==31){
      e.stopPropagation();
      glossary(here.s.word||words[here.n][0],link);
    }
  },true);
})();
