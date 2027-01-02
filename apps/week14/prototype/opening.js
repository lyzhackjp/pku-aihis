/* 候选，未经教师确认。仅第十四周封面、导入与第一节。 */
(() => {
  'use strict';
  const W = window.W14, D = W.D, {esc} = window.Deck;
  const pages = window.DECK_DATA.pages.slice(1);
  const queries = Object.fromEntries(D.S1.records.map(r => [r.查询, r]));
  const params = k => JSON.parse(queries[k].条件);
  const hit = k => esc(queries[k].命中数);
  const controls = (name, opts, active) => opts.map(([key, label]) =>
    `<button type="button" data-do="${name}" data-v="${esc(key)}" aria-pressed="${key === active}">${esc(label)}</button>`).join('');
  const menu = (name, opts, active, label) => `<select aria-label="${label}" data-field="${name}">${opts.map(([k,t]) =>
    `<option value="${esc(k)}" ${k===active?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
  const note = t => `<p class="fine">${t}</p>`;
  const pair = (a,b) => `<div class="pair"><section>${a}</section><section>${b}</section></div>`;
  const rule = (a,b) => `<div class="rule"><span>${a}</span><b>${b}</b></div>`;
  const group = t => `<div class="switch">${t}</div>`;
  const pager = (s,n,total,label='条') => `<div class="pager"><button data-do="${n}" data-v="${(s[n]+total-1)%total}">上一${label}</button>
    <b>${s[n]+1} / ${total}</b><button data-do="${n}" data-v="${(s[n]+1)%total}">下一${label}</button></div>`;
  const ja = t => `<span lang="ja">${esc(t)}</span>`;
  const PARTS = [['一', '问题与检索', 'S0—S1'], ['二', '阅读与材料', 'S2—S3'], ['三', '分析与论证', 'S4'], ['四', '起草与修改', 'S5—S6'], ['五', '核注、格式与模拟评审', 'S7—S8'], ['六', '投稿包与真实回顾', 'S9']];
  const WHO = {
      L0: { S0: '作者', S1: '作者＋一个聊天窗口', S2: '作者', S3: '作者', S4: '作者', S5: '作者', S6: '作者＋聊天窗口', S7: '作者', S8: '作者＋聊天窗口', S9: '作者' },
      L1: { S0: '作者', S1: '作者', S2: '读证员', S3: '读证员', S4: '框架顾问', S5: '作者', S6: '框架顾问', S7: '读证员', S8: '框架顾问＋读证员', S9: '作者' },
      L2: { S0: '作者（框架提替代表述）', S1: '检索职能', S2: '读证职能', S3: '读证职能', S4: '框架职能＋插件', S5: '作者', S6: '框架职能', S7: '读证职能＋citecheck', S8: '审稿人甲、乙', S9: '宿主生成草稿，作者写责任声明' } };
  const types = [
    ['实际计算','页面或宿主按记录计数、比对或检查。'],
    ['实际运行','课前实际调用工具或模型，可查运行记录。'],
    ['预存回放','重看课前运行时保存的结果。'],
    ['教学构造','为课堂比较而设计的示例。']
  ];
  function cover(s) {
    const chapter = p => p.kicker.match(/\s([一二三四五六])\s/)?.[1] || (/结语/.test(p.kicker)?'结':'');
    const byType = t => pages.filter(p=>p.mode.split(/[＋｜]/).some(x=>x.trim().startsWith(t)));
    const index = [...PARTS, ['结','覆盖对照与提示词','结语']].map(([id,title,range])=>{
      const list = pages.filter(p=>chapter(p)===id);
      return `<a href="#${list[0].id}"><b>${id}</b><span>${title}</span><small>${range}　${list.length} 页</small></a>`;
    }).join('');
    const modes = `<p>一页可以有几种结果。再点选中项可收起。</p>
      ${group(controls('tier',types.map(([t])=>[t,`${t} · ${byType(t).length}`]),s.tier))}
      ${s.tier ? `<p>${types.find(x=>x[0]===s.tier)[1]}</p><div class="targets">${byType(s.tier).map(p=>`<a href="#${p.id}" title="${esc(p.title)}">${p.id}</a>`).join('')}</div>`:''}`;
    return `<div class="cover">
      <section><div class="eyebrow">第十四讲　 /　 从研究到写作</div>
      <h2>AI 进入论文流程以后，我怎样知道每一步做到了哪里，读者又怎样从终稿查回<strong>我的问题、材料与判断？</strong></h2>
      <p>从一个空文件夹出发，走过十站，交出一篇课程论文、一份使用说明和一个出处材料包。</p>
      <a class="start" href="#D00M">先看十站地图　→</a></section>
      <section>${group(controls('view',[['home','六节与结语'],['types','结果从哪里来']],s.view))}
      ${s.view==='home'?`<div class="chapters">${index}</div>`:modes}
      ${note('顶栏“材料包”只列清单。受限正文由教师在相应页面导入。')}</section></div>`;
  }

  // 与 W.treeHTML 共用同一归站规则。无站号时不能由文件名反推写入时刻。
  const stationOf = W.fileStation;
  const filesAt = k => D.tree.filter(f=>!f.path.startsWith('.wb/') && W.ST.indexOf(stationOf(f))<=k);
  const docs = [
    ['研究流程卡','记下当前的问题、实际进展、待决事项和下一步。','导入、附录四','一行连起问题、输入、工具承担的工作、本人核验、产物与下一步。','已有茅文题录，核过结论第 175 页，其余各家仍待阅读。这样的记录能让人找到返工处。'],
    ['阶段门','检查这一步的产物够不够下一步使用。','第一节 1.3','用途变了，核验要求也会变。过门时写明核到了哪里，还有什么疑问。','识读出字以后，直接引用还要对原图、版本和读序。缺少关键反证时可退回检索。'],
    ['最低可复核记录','让别人能接手、抽查或推翻这一步的必要记录。','第一节 1.3','定题要留版本和取舍理由。检索要留入口、查询、日期、覆盖和停止理由。','阅读还需注明版本、实际读过的范围和原文位置。单有一条题录，仍不能转述作者的判断。']
  ];
  // 按本次演示的简释入口记首见页，讲义中的讲解处另列。
  const firstPage = ['D00M','D03','D01'];
  const terms = docs.map(([word],i)=>[i,word]);
  function glossary(s) {
    const [word,brief,where,full,example] = docs[s.term];
    return `${group(controls('word',terms,s.term))}
      <article><h2>${word}</h2>${note(`教学用语 · 讲义${where}`)}
      ${pair(`<h3>${brief}</h3><p>${full}</p>`,`<h3>怎样用</h3><p>${example}</p>`)}
      <div><button data-do="first" data-v="${firstPage[s.term]}">演示首见页 · ${firstPage[s.term]} →</button></div></article>`;
  }
  function folder(s) {
    const files = filesAt(s.k), station = W.ST[s.k];
    if (!files.length) return '<article><h2>空文件夹</h2><p>回到地图，选 S0，查看第一批文件。</p></article>';
    const groups = {};
    for (const f of files) {
      const a=f.path.split('/');
      const dir = a.length>2?a.slice(0,2).join('/'):a.length===2?a[0]:'（本机）';
      (groups[dir] ||= []).push(f);
    }
    const names=Object.keys(groups).sort(), name=names[s.dir], list=groups[name];
    const f=list[s.file], fresh = list.filter(x=>stationOf(x)===station).length;
    return pair(`<h3>${station} 及以前 · ${files.length} 件</h3>
      ${menu('dir',names.map((n,i)=>[i,`${n} (${groups[n].length})`]),s.dir,'文件目录')}
      ${rule('目录件数',list.length)}${rule('本站新增',fresh)}
      ${note(`共 ${names.length} 个目录或分组。全表 ${D.tree.filter(x=>!x.station).length} 件无站号，按路径归站。`)}`,
      `<h3>${stationOf(f)} ${stationOf(f)===station?'本站新增':'此前留存'} · ${f.station?'据站号':'按路径'}</h3>
      <p class="path">${esc(f.path)}</p>${pager(s,'file',list.length,'件')}`);
  }
  function card(s) {
    const x = D.stations[s.k];
    const lines = D.stations.map((d,i)=>`<div><b>${d.id}</b> ${d.name}　${i<=s.k?esc(d.状态):'未开始'}</div>`).join('');
    const question = x?.plugin_q.filter(q=>W.plugins.includes(q.plugin)).map(q=>esc(q.q)).join(' ');
    return pair(`<div class="stations">${lines}</div>`,x?`<h3>${x.id} 作者记录 · ${esc(x.日期)}</h3>
      <p>${esc(x.gate)} ${question||''}</p><p>${esc(x.作者判断)}</p>
      ${s.id==='D03'?note(`本页试勾${s.scope.every(Boolean)?'已齐':'未齐'}，不改作者记录。`):''}`:'<h3>尚未开始</h3><p>选站后可看作者当时的判断。</p>');
  }
  function map(s) {
    const x=D.stations[s.k], f=filesAt(s.k);
    const slider = `<div class="track"><b data-label>${x?.id||'空夹'}</b>
      <input type="range" min="-1" max="9" aria-label="推进到" data-field="k" value="${s.k}">
      <span>累计 <b>${f.length}</b> 件</span></div>`;
    const route = group(controls('k',D.stations.map((d,i)=>[i,d.id]),s.k));
    const who = [['L0','纸笔或文档＋聊天窗口'],['L1','两个智能体'],['L2','指挥＋职能']];
    const door = x?`<h2>${x.id}　${x.name}</h2><h3>${esc(x.gate)}</h3>
      ${note(`本站新增 ${f.filter(y=>stationOf(y)===x.id).length} 件。文件按站归组，不按写入时间排序。`)}`:
      '<h2>空文件夹</h2><h3>从 S0 的问题意识到 S9 的投稿包</h3><p>先选一站，再换分工。过门前要答的问题变了吗？</p>';
    return `${slider}${route}${pair(door,`<h3>谁来做</h3>${group(controls('impl',who.map(([k])=>[k,k]),s.impl))}
      ${note(who.find(([k])=>k===s.impl)[1])}<h3 class="accent">${x?WHO[s.impl][x.id]:'选站查看分工'}</h3>`)}
      <p class="recordline">流程卡记进展　·　AI 使用日志整理成说明　·　引注表指向原页</p>`;
  }
  function plan(s) {
    const qb = D.S1.queries.filter(q=>/^B/.test(q.id));
    const P = q => q.params || {};
    const plans = {
      A: { name: 'Q-A 两个时刻', text: '议会怎样说明“皇统”：1946 年皇室典范审议与 2005—2026 年皇位继承论争的比较', real: false,
        rows: [['—', '皇統、男系、皇位繼承', '（不限）', '第 90—91 回帝国议会', '1946 年的说明'], ['—', '皇位継承、皇室典範', '（不限）', '第 162—165 回、第 221 回国会', '2005 年后的论争']] },
      B: { name: 'Q-B 政府答辩（作者选定）', text: '政府在议会中怎样为皇位继承制度辩护——从金森德次郎到 2026 年法案说明', real: true,
        rows: qb.map((q) => [q.id, P(q).any || '', P(q).speakerPosition || P(q).speakerRole || P(q).speaker || '（不限）', P(q).sessionFrom ? `第 ${P(q).sessionFrom} 回国会` : [P(q).from, P(q).until].filter(Boolean).join(' 至 ') || '未设日期', q.purpose || '']) },
      C: { name: 'Q-C 用语', text: '“男系”何时成为议会中的争点：会议录中“皇統”“男系”“女系”的用法变化（1946—2026）', real: false,
        rows: [['—', '男系', '（不限）', '1947—2026', '用法变化'], ['—', '女系', '（不限）', '1947—2026', '用法变化'], ['—', '皇統', '（不限）', '第 90—91 回帝国议会', '起点']] } }[s.q];
    const row=plans.rows[s.row];
    return `${group(controls('q',[['A','Q-A 两时点'],['B','Q-B 答辩'],['C','Q-C 用语']],s.q))}
      ${pair(`<div class="eyebrow">${plans.real?'作者选定 · 2026-12-14':'教学构造 · 未执行'}</div><h2>${plans.text}</h2>
      ${note(plans.real?'仅列 B 组，另有 T、C、D 组查询。':'比较检索思路，不能据这份清单报告命中。')}`,
      `<h3>S1 检索清单 · ${plans.real?row[0]:'方案 '+(s.row+1)}${plans.real?`　${hit(row[0])} 条命中`:''}</h3>
      ${rule('关键词',ja(row[1]||'未设'))}${rule('发言者或职务',ja(row[2]))}${rule('范围',esc(row[3]))}
      <p>${esc(row[4])}</p>${pager(s,'row',plans.rows.length)}`)}`;
  }
  const words = ['皇統','男系','女系','女帝','女性天皇'];
  const systems = [['all','两套会议录'],['teikoku','帝国议会'],['kokkai','国会']];
  function sample(keyword,system) {
    return D.S4.kwic.filter(h=>(system==='all'||(h.date<'1947'?'teikoku':'kokkai')===system) &&
      (h.term===keyword||(h.left+h.hit+h.right).includes(keyword)));
  }
  function chart(s,a) {
    const peer = s.kw==='女性天皇'?'女帝':'女性天皇', b=sample(peer,s.sys);
    const decade = rows=>W.count(rows,r=>r.date.slice(0,3)+'0');
    const u=decade(a),v=decade(b);
    const years=[...new Set([...Object.keys(u),...Object.keys(v)])].sort();
    const max=Math.max(1,...Object.values(u),...Object.values(v));
    const bar = n=>`<div><i style="width:${100*n/max}%"></i><b>${n}</b></div>`;
    const summary = `<div><div class="eyebrow">${ja(s.kw)} · 含词上下文</div>
      <h2><strong>${a.length}</strong> 条</h2>${rule('其中以此词为目标',a.filter(h=>h.term===s.kw).length+' 条')}
      ${rule('不同发言链接',new Set(a.map(h=>h.speechURL)).size+' 个')}
      ${note('一条发言可有多行上下文。只在已取回的样本中计数，按发言日期以 1947 年为界分组。')}</div>`;
    return pair(summary,`<div class="figure"><div class="axis"><span>年代</span>${ja(s.kw)}${ja(peer)}</div>
      ${years.map(y=>`<div class="bars"><span>${y}</span>${bar(u[y]||0)}${bar(v[y]||0)}</div>`).join('')}
      ${note('同刻度，单位为行。只列两词至少有一条记录的年代。')}</div>`);
  }
  function excerpt(s,a) {
    if(!a.length) return '<h2>这组条件下没有保存的例句。请换词或切换系统。</h2>';
    const examples=a.slice(0,5), h=examples[s.example];
    const text=(h.left+h.hit+h.right).split(s.kw).map(esc).join(`<mark>${s.kw}</mark>`);
    return `<article>${note(`国立国会图书馆 · ${h.date<'1947'?'帝国议会':'国会'}会议录 · 系统文本节录 · 前 ${examples.length} 条`)}
      <blockquote lang="ja">${text}</blockquote>
      <p>${esc(h.date)}　${ja(h.speaker||'未署名')}　<a href="${esc(h.speechURL)}" target="_blank" rel="noopener noreferrer">原发言 ↗</a></p>
      ${note(`${esc(h.speechID)}　原目标词 ${ja(h.term)}，标黄为所选词。`)}
      ${pager(s,'example',examples.length)}</article>`;
  }
  function scriptForms() {
    return `<h3>国会会议录 · 2026-12-14 保存的命中数</h3>
      ${pair(...['C02','B13'].map(k=>{
        const p=params(k);
        return `<div class="eyebrow">${k} · ${k==='C02'?'新字体':'旧字体'}</div><h2>${ja(p.any)}　<strong>${hit(k)}</strong> 条</h2>
          <p>${p.from?`${p.from} 至 ${p.until}`:'未设日期上下限'}</p>`;
      }))}
      <p>两次查询的日期条件不同。单凭总数相同，还不能断定系统怎样处理新旧字形。</p>
      ${note('帝国议会战前部分的识读文本另有漏检风险。引用前须回查画像。')}`;
  }
  function results(s) {
    const a=sample(s.kw,s.sys);
    return `<div class="tools">${menu('kw',words.map(w=>[w,w]),s.kw,'关键词')}
      ${menu('sys',systems,s.sys,'会议录系统')}</div>`+(s.view==='example'?excerpt(s,a):chart(s,a));
  }
  function runs(s) {
    const list=D.runs.filter(r=>r.station==='S1'&&/tool:/.test(r.action));
    const stats=Object.entries(W.count(list,r=>`${r.action} · ${r.result}`));
    const last=list.slice(-6), r=last[s.run];
    return pair(`<h3>S1 工具记录 · ${list.length} 份</h3>
      <div class="counts">${stats.slice(s.stat*4,s.stat*4+4).map(([k,v])=>rule(esc(k),v)).join('')}</div>
      ${pager(s,'stat',Math.ceil(stats.length/4),'组')}`,
      `<h3>末六次 · 运行 #${r.seq}</h3><p>${esc(r.time.slice(0,10))}　${esc(r.actor.id)}</p>
      <p>${esc(r.action)}　${esc(r.result)}</p>${pager(s,'run',last.length,'次')}`);
  }

  function stop(s) {
    const scopes=[
      ['国会会议录','按皇位継承、男系、男系男子、女性天皇、女系、皇室典範等词与职务检索。主要时段为 1947-05-03 至 2026-12-31。'],
      ['帝国议会会议录','查第 90—91 回的皇位、皇統、女帝及第 91 回皇室典範案委员会。'],
      ['参考人、公述人',`国会查「皇位継承」，B09 参考人 ${hit('B09')} 条，B10 公述人 ${hit('B10')} 条。`],
      ['指定论者姓名',`国会按姓名查，B11 ${ja(params('B11').speaker)} ${hit('B11')} 条，B12 ${ja(params('B12').speaker)} ${hit('B12')} 条。`]
    ];
    const ok=s.scope.every(Boolean);
    return `<div class="decision ${ok?'':'missing'}"><b>${ok?'S1 放行 · 四项齐全':'S1 不放行 · 缺 '+s.scope.filter(x=>!x).length+' 项'}</b><span>停止理由试写　2026-12-14</span></div>
      <div class="scopes">${scopes.map(([title,detail],i)=>
        `<label><span><input type="checkbox" data-field="scope" data-i="${i}" ${s.scope[i]?'checked':''} aria-label="${title}"> ${title}</span>
        <span class="${s.scope[i]?'':'cut'}">${detail}</span></label>`).join('')}</div>
      ${note(ok?'限以上范围，先转入阅读。若论证仍缺反证，再回查。':'划去的部分不计入试写。补齐范围再判断，作者原记录仍见流程卡。')}`;
  }
  function zeros() {
    return `<h3>国会会议录 · 2026-12-14</h3>`+pair(...[['B03','B04'],['B11','B12']].map(([a,b],i)=>
      `<h3>${i?'发言者姓名 · 不限日期':'职务栏 · 皇位継承'}</h3>`+[a,b].map(k=>{
        const p=params(k);
        return rule(`${k}　${ja(p.speaker||p.speakerPosition)}${i?'':`<small>${p.from} 至 ${p.until}</small>`}`,hit(k)+' 条');
      }).join('')+`<p>${i?'只能说，按这两个姓名未检出相应发言。不能据此断言两人从未发言。':'职务栏常登记具体官职。改用 C02 撤去职务限制，检查原有写法。'}</p>`));
  }
  function positions(s) {
    const a=D.S1.positions.slice(0,8);
    return pair(`<h2>C02 · ${ja(params('C02').any)}</h2><p>撤去职务限制后，国会会议录共命中 ${hit('C02')} 条。分组表列原记录前八项，含空栏。</p>
      ${note('发言数按职务栏分组，不代表发言人数。B04 的日期上限也不同。')}`,
      `<h3>职务栏　/　发言数</h3>${a.slice(s.pos*4,s.pos*4+4).map(p=>rule(ja(Object.values(p)[0]),esc(Object.values(p)[1]))).join('')}
      ${pager(s,'pos',2,'组')}`);
  }
  const tabs={
    D00M:[['home','十站地图']],
    D01:[['home','问题与清单'],['practice','收窄一次']],
    D02:[['home','年代'],['example','例句'],['forms','字形'],['runs','运行']],
    D03:[['home','停止理由'],['zeros','两种零命中'],['positions','职务栏']]
  };
  const home={D00:cover,D00M:map,D01:plan,D02:results,D03:stop};
  const views={folder,card,glossary,example:results,forms:scriptForms,runs,zeros,positions,
    practice:()=>pair('<h3>戊戌示范 · 讲义图 2</h3><p>“袁世凯是否告密”可以缩小为“告密消息在政变过程的哪一个环节起作用？”</p><p>区分政变爆发、捕拿新党和消息到京，回查各说的版本与档案时点。</p>',
      '<h3>收窄一次</h3><p>列出对象、时空、疑问、可行性与边界。自己留下一版问题，写明现有哪类材料可能回答它。</p><p>戊戌例只演示怎样提问。</p>')};
  const initial = id=>({id,view:'home',tier:'',k:id==='D00M'?-1:id==='D01'?0:1,impl:'L2',q:'B',row:0,
    kw:'皇統',sys:'all',example:0,scope:[true,true,true,true],pos:0,run:0,stat:0,dir:0,file:0,term:0,brief:-1});
  function screen(s) {
    if(s.id==='D00')return cover(s);
    const body=(views[s.view]||home[s.id])(s);
    if(s.aux) return `<div class="switch"><button data-do="back">← 返回</button><b>${({folder:'论文文件夹',card:'流程卡 · 实际记录',glossary:'概念表'})[s.view]}</b></div><div class="study">${body}</div>`;
    const term=s.id==='D00M'?0:s.id==='D03'?1:2;
    return `${group(controls('view',tabs[s.id],s.view))}
      <div class="study">${body}</div>
      <div class="foot">
      <div class="brief" role="status">${s.brief<0?'':docs[s.brief][1]}</div>
      <div class="switch">${controls('brief',[[term,docs[term][0]+' ？']],s.brief)}
      ${s.origin ? `<button data-do="resume">← 返回 ${s.origin} 词条</button>` :
        controls('aux',[['glossary','概念表'],['folder','文件夹'],['card','流程卡']],'')}</div></div>`;
  }
  const selectors = t => t.dataset.do?
    `[data-do="${t.dataset.do}"]${t.closest('.pager')?`:nth-child(${t.previousElementSibling?3:1})`:`[data-v="${t.dataset.v}"]`}`:
    `[data-field="${t.dataset.field}"]${t.dataset.i==null?'':`[data-i="${t.dataset.i}"]`}`;
  function mount(el,id) {
    if(el.openingState)return;
    let s=el.openingState=initial(id);
    let leaveVisit;
    const paint=sel=>{
      el.innerHTML=`<div class="opening">${screen(s)}</div>`;
      if(sel)el.querySelector(sel)?.focus({preventScroll:true});
    };
    // 临时回查只借用首见页的显示区，保留原来两页各自的操作与词条。
    el.visitTerm=(origin,term)=>{
      const deck=el.closest('deck-container'), slide=el.closest('deck-slide');
      const saved=s;
      s={...initial(id),origin,brief:term};
      deck.go(id);
      paint('[data-do="resume"]');
      const observer=new MutationObserver(()=>{
        if(!slide.classList.contains('current'))leaveVisit?.(false);
      });
      observer.observe(slide,{attributes:true,attributeFilter:['class']});
      leaveVisit=resume=>{
        observer.disconnect();
        leaveVisit=null;
        s=saved;
        paint();
        if(resume){
          deck.go(origin);
          deck.querySelector('deck-slide.current [data-do="first"]')?.focus({preventScroll:true});
        }
      };
    };
    function change(t) {
      const key=t.dataset.do||t.dataset.field;
      let focus=selectors(t);
      const raw=t.dataset.v??t.value;
      const value=typeof s[key]==='number'?Number(raw):raw;
      if(key==='first'){
        el.closest('deck-container').querySelector(`w14-page[pid="${raw}"]`).visitTerm(id,s.term);
        return;
      }
      if(key==='resume'){leaveVisit(true);return;}
      if(key==='back'){
        s.view=s.aux.view; focus=s.aux.focus; s.aux=null;
      }else if(key==='aux'){
        s.aux={view:s.view,focus}; s.view=raw;
        if(raw==='glossary')s.term=s.brief>=0?s.brief:id==='D00M'?0:id==='D03'?1:2;
        focus='[data-do="back"]';
      }else if(key==='scope')s.scope[t.dataset.i]=t.checked;
      else if(key==='brief')s.brief=s.brief===value?-1:value;
      else if(key==='word')s.term=Number(raw);
      else if(key==='tier')s.tier=s.tier===value?'':value;
      else {
        if(key==='q'&&s.q!==value)s.row=0;
        if(key==='kw'||key==='sys')s.example=0;
        if(key==='k'&&s.k!==value)s.dir=s.file=0;
        if(key==='dir')s.file=0;
        s[key]=value;
      }
      paint(focus);
    }
    el.addEventListener('click',e=>{const t=e.target.closest('button[data-do]');if(t)change(t);});
    el.addEventListener('input',e=>{
      if(e.target.dataset.field==='k')el.querySelector('[data-label]').textContent=W.ST[e.target.value]||'空夹';
    });
    el.addEventListener('change',e=>{if(e.target.dataset.field)change(e.target);});
    window.addEventListener('keydown',e=>{
      if(!el.closest('deck-slide.current')||document.querySelector('.overview,dialog[open]')||e.isComposing)return;
      if(e.key==='Escape'&&leaveVisit){
        e.preventDefault();e.stopImmediatePropagation();leaveVisit(true);return;
      }
      if(e.key==='Escape'&&(s.aux||s.brief>=0)){
        e.preventDefault();e.stopPropagation();
        change(el.querySelector(s.aux?'[data-do="back"]':'[data-do="brief"]'));
      }
    },true);
    el.addEventListener('keydown',e=>{
      if(['ArrowRight','ArrowLeft','Home','End','PageDown','PageUp'].includes(e.key))e.stopPropagation();
    });
    paint();
  }
  W.opening = {initial,screen,mount,ui:{controls,menu,note,pair,rule,group,pager,ja,folder,card}};
})();
