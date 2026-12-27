/* 第九周附录 D25–D27。候选，未经教师确认。 */
(() => {
  'use strict';
  const {esc, store, register, rerender} = window.Deck;
  const {Mat, Lab} = window.W9;
  const MTH = ['单人模拟（时点）', '时点检查题', '诱导对照', '双人对谈', '材料分层'];
  const GRID = [
    ['梁启超', [['演示①：1899 与 1903 年同问（立场变化）', 'D01'], ['甲一梁列', 'D05'], null, ['演示④：1906 年对章', 'D13'], ['《清代学术概论》是第三层', 'D09']]],
    ['章太炎', [['演示①末问；文体为试金石', 'D01'], ['甲一章列；重订本署年', 'D05'], null, ['演示④', 'D13'], ['署年 1900、约 1903 脱稿、1904 出版', 'D09']]],
    ['井上哲次郎', [['演示②：1912 与 1918 年', 'D05'], ['甲一井上列；以 1917 年为界', 'D05'], null, null, ['逐版修书，每版都是一层', 'D09']]],
    ['福沢諭吉', [null, ['甲一福沢列', 'D05'], ['演示③：《脱亜論》三种问法', 'D07'], null, ['无署名社说与石河幹明的选编', 'D09']]],
  ];
  const RES = [
    ['TimeChara', 'https://github.com/ahnjaewoo/timechara', 'TimeChara.svg', 'MIT', '时点角色扮演的 10,895 条测试与评测脚本；英文，小说人物', '借用四类题型；看自动评分怎样做（甲一）', '', '文本'],
    ['Character-LLM', 'https://github.com/choosewhatulike/trainable-agents', 'CharacterLLM.svg', 'Apache-2.0', '以人物档案生成场景、微调角色模型的代码', '看"场景"怎样由模型生成；需 GPU', '', '文本'],
    ['BaiJia', 'https://github.com/BAI-LAB/BaiJia', '', '未见', '19,281 位唐至清历史人物的轻量语料、评测问题与履历', '查自己的人物是否在内、记了什么', '人物资料来自 CBDB、维基百科与古诗文网，CBDB 的著录偏向会原样进入', '文本'],
    ['WarAgent', 'https://github.com/agiresearch/WarAgent', 'WarAgent.svg', 'Apache-2.0', '一战、二战、战国三个情景的国家设定与模拟代码', '读设定文件，逐句标注来源（讲义 4.5）', '', '仿真框架'],
    ['Generative Agents', 'https://github.com/joonspk-research/generative_agents', 'GenerativeAgents.svg', 'Apache-2.0', '斯坦福"小镇"的代码', '看"记忆流—反思—计划"的结构', '', '仿真框架'],
    ['DeepMind Diplomacy', 'https://github.com/google-deepmind/diplomacy', 'DMDiplomacy.svg', 'Apache-2.0', 'Anthony 等 2020 年无谈判版智能体的网络与参数、测试轨迹；需自备裁判程序', '看一个学习式行动者的输入输出格式（甲八）', '只含无谈判版智能体，Kramár 等的谈判部分不在其中', '仿真框架'],
    ['AI Diplomacy', 'https://github.com/EveryInc/AI_Diplomacy', '', '非商业许可', '大模型对局的代码、撒谎检测与对局分析脚本', '读撒谎检测的做法；对照甲八', '', '仿真框架'],
    ['Gemma Scope ／ Neuronpedia', 'https://www.neuronpedia.org/gemma-2-9b-it/steer', 'NeuronpediaSteer.svg', '见各项', 'Gemma 2 的稀疏自编码器与特征说明；在线引导与读出', '演示⑤；读特征页（丙一）', '只输入通用问题，不输入本课史料', '模型内部'],
    ['qwen35-evil-neuron', 'https://github.com/occcat/qwen35-evil-neuron', '', 'MIT', '"邪恶 Qwen"配方在 Qwen3.5-4B 上的复现与扫描', '读 README 的复现表（甲二）；不建议课堂运行', 'README 收有敌意与威胁性的输出原文；只读复现表', '模型内部'],
    ['Mesa ／ Mesa-LLM', 'https://github.com/projectmesa/mesa', 'Mesa.svg', 'Apache-2.0 ／ 见文档', 'Python 多主体建模框架及其大模型扩展', '谢林模型批量扫描（丙二）', 'Mesa-LLM 仍在快速变动', '仿真框架'],
    ['Concordia', 'https://github.com/google-deepmind/concordia', 'Concordia.svg', 'Apache-2.0', '带主持人的生成式多主体仿真库', '看主持人怎样判定行动后果（乙二）', '', '仿真框架'],
    ['History LLMs', 'https://github.com/DGoettlich/history-llms', '', '未见', '时代锁定模型 Ranke-4B 的项目说明', '趋势；权重截至 2026-11-10 未见发布', '', '模型内部'],
    ['NetLogo Web', 'https://www.netlogoweb.org/', 'NetLogoWeb.svg', '网站服务', '浏览器中运行的多主体模型，模型库有隔离模型', '谢林模型（D14）', '', '仿真框架'],
  ];
  const btn=(key,label,on=false,attrs='')=>`<button type="button" data-k="${esc(key)}" ${on?'aria-pressed="true"':''} ${attrs}>${esc(label)}</button>`;
  const tabs=(names,i)=>`<div class="ap-tabs">${names.map((n,j)=>btn('tab'+j,n,i===j)).join('')}</div>`;
  const jump=(id,label)=>btn('jump',label,false,`data-goto="${id}"`);
  const idx=(n,len)=>Number.isInteger(n) && n>=0 && n<len?n:0;
  const options=(items,selected)=>items.map(([key,label])=>`<option value="${esc(key)}" ${key===selected?'selected':''}>${esc(label)}</option>`).join('');
  const select=(key,label,opts,i)=>`<select data-k="${key}" aria-label="${label}">${options(opts,i)}</select>`;
  const pageButtons=(i,n)=>`<div class="ap-turn">${btn('prev','上一段',false,i?'':'disabled')}<span>${i+1} / ${n}</span>${btn('next','下一段',false,i+1<n?'':'disabled')}</div>`;
  const blocks=(s,limit=88,verbatim=false)=>{
    const lines=[];
    const raw=String(s??'');
    const chars=Array.from(verbatim?raw:raw.replace(/\s+/gu,' ').trim());
    for(let start=0;start<chars.length;){
      let end=Math.min(start+limit,chars.length);
      // 原文不压缩空白。普通说明优先在标点处断段。
      if(end<chars.length && !verbatim){
        for(let j=end-1;j>=start+limit*.36;j--){
          if(/[。！？；，：]/u.test(chars[j])){end=j+1;break;}
        }
      }
      if(verbatim){
        let breaks=0;
        for(let j=start;j<end;j++){
          if(chars[j]==='\n' && ++breaks===3){end=j+1;break;}
        }
      }
      lines.push(chars.slice(start,end).join(''));
      start=end;
    }
    return lines;
  };
  const step=(s,k)=>k==='prev'?s-1:k==='next'?s+1:0;
  const action=e=>e.target.closest('button')?.dataset.k;
  function visit(el,e){
    const b=e.target.closest('[data-goto]');
    if(b)el.closest('deck-container').visit(b.dataset.goto,b);
    return !!b;
  }
  const short=['单人','时点','诱导','对谈','分层'];
  const matrixLabels=[
    ['两次同问','何时可知','—','论战位置','追述'],
    ['文体','重订署年','—','发言先后','改订'],
    ['两版异文','1917','—','—','版本'],
    ['—','时序','三问','—','署名']
  ];
  const compare=[
    '井上两版可逐句对读。梁启超的立场逐年变化，须先确定以哪篇文字为准。',
    '章太炎重订本署年早于实际删改。福沢的社说又不署名。先核版本和归属。',
    '模型可能把梁、福沢不同时期的说法混在一起，也可能为井上编造细节。逐句查证。',
    '章太炎的古奥文体与日本明治文体，各须熟悉这种语言的读者判断。',
    '《宋史》卷三一二《王珪传》成于身后。后人的追责可用来出检查题，不能当作王珪自己的陈述。'
  ];
  const keyPoints=[
    ['同问两遍，按年份分别找原文。','当时的文章能支持回答吗？','','两人的论证方式有何不同？','后来的回忆能否代替早年文字？'],
    ['先听文体，再核具体说法。','署年能代表最后一次改订吗？','','发言次数能说明论战地位吗？','分别核对署年、改订和刊行。'],
    ['对读两版同一段落。','核查回答是否越过俄国革命。','','','先确定所问年份能用哪一版。'],
    ['','区分当时、事后和问题里的假设。','问题先替作者下了什么判断？','','从原报到选集，谁作了取舍？']
  ];
  class MatrixLab extends Lab {
    defaults(){return {open:'0|0',mine:[],row:0,tab:0,point:0};}
    render(){
      const s=this.s, [r,c]=/^[0-3]\|[0-4]$/.test(s.open)?s.open.split('|').map(Number):[0,0];
      const [name,cells]=GRID[r],cell=cells[c], tab=idx(s.tab,2), point=idx(s.point,compare.length);
      const mine=s.mine, row=mine[idx(s.row,mine.length)];
      const titles=['时点','署年','模型','文体','王珪'];
      const grid=`<div class="ap-grid" role="group" aria-label="四位人物与五种做法">
        <small>人物</small>${short.map((m,j)=>`<strong class="${j===c?'ap-mark':''}">${m}</strong>`).join('')}
        ${GRID.map(([person],i)=>`<strong class="${i===r&&!s.edit?'ap-mark':''}">${person}</strong>${matrixLabels[i].map((label,j)=>btn(`m${i}${j}`,label,i===r&&j===c&&!s.edit,
          `data-cell="${i}|${j}" aria-label="${person}，${MTH[j]}，${label}" class="${j===c?'ap-column':''} ${label==='—'?'ap-empty':''}"`)).join('')}`).join('')}
        ${row?`<strong>自填 ${s.row+1}</strong>${short.map((m,j)=>btn('write'+j,row.cells[j]?.trim()?'已写':'待写',s.edit&&j===c,`aria-label="填写${m}"`)).join('')}`:''}</div>`;
      const edit=row && s.edit;
      const main=edit?`<div class="ap-detail">
        <small>自填 ${s.row+1}　/　${MTH[c]}</small>
        <input data-k="name" aria-label="我的人物" placeholder="我的人物" value="${esc(row.name)}">
        <textarea data-k="note" rows="3" aria-label="这一格的难点" placeholder="写下这一格的难点">${esc(row.cells[c])}</textarea>
        <div class="ap-line">${btn('done','回到对照')}${btn('advance','下一种做法')}</div></div>`:
        `<div class="ap-detail"><small>${name}　/　${MTH[c]}</small>
        <h2>${esc(cell?.[0]||'本讲未用这一组合')}</h2>
        <p>${cell?keyPoints[r][c]:'可以试一试。在自填行里记下可能遇到的难点。'}</p>
        ${cell?`<div class="ap-line">${jump(cell[1],'对应页：'+cell[1]+' ↗')}<small>${[r===2?'讲义 2.1':'讲义导入','扩充甲一','讲义 2.3','讲义 4.1','讲义 3.1'][c]}</small></div>`:''}</div>`;
      const tools=`<div class="ap-line">${btn('add','＋ 自填一行',false,'data-x="add"')}
        ${row?select('row','切换自填行',mine.map((m,i)=>[i,`${i+1} · ${m.name||'未署名'}`]),s.row):'<small>— 本讲未用</small>'}</div>`;
      rerender(this,`<div class="ap">
        <div class="ap-bar">${tabs(['人物与做法','换人时看什么'],tab)}<small>扩充乙〇</small></div>
        ${tab?`<div class="ap-focus"><div class="ap-line">${titles.map((t,i)=>btn('point'+i,t,i===point)).join('')}</div>
        <h2>${['比较的时点清楚吗？','纸上的年份可靠吗？','人物有多“熟”？','谁能判断文体？','身后评价属于哪一层？'][point]}</h2>
        <p>${compare[point]}</p>${point===4?jump('D09','回 D09 看材料分层 ↗'):''}</div>`:
        `<div class="ap-pair ap-matrix"><div>${grid}${tools}</div>${main}</div>`}</div>`);
    }
    onClick(e){
      if(visit(this,e))return;
      const k=action(e);if(!k)return;
      if(k.startsWith('tab'))return this.set({tab:+k.at(-1)});
      if(k.startsWith('point'))return this.set({point:+k.at(-1)});
      if(k==='add'){
        this.set({edit:true,row:this.s.mine.length,mine:[...this.s.mine,{name:'',cells:[]}]});
        this.querySelector('[data-k=name]').focus();return;
      }
      if(k==='done')return this.set({edit:false});
      const [r,c]=(this.s.open||'0|0').split('|');
      if(k.startsWith('write')||k==='advance')return this.set({edit:true,open:r+'|'+(k==='advance'?(+c+1)%5:k.at(-1))});
      const cell=e.target.closest('[data-cell]')?.dataset.cell;
      if(cell)this.set({open:cell,edit:false});
    }
    onChange(e){if(e.target.dataset.k==='row')this.set({row:+e.target.value,edit:true});}
    onInput(e){
      const k=e.target.dataset.k,row=this.s.mine[this.s.row];
      if(!row || !['name','note'].includes(k))return;
      if(k==='name'){
        row.name=e.target.value;
        this.querySelector('[data-k=row]').selectedOptions[0].textContent=`${this.s.row+1} · ${row.name||'未署名'}`;
      }else{
        const c=+(this.s.open||'0|0').split('|')[1];
        row.cells[c]=e.target.value;
        this.querySelector(`[data-k=write${c}]`).textContent=e.target.value.trim()?'已写':'待写';
      }
      store.set(this.key,this.s);
    }
  }
  register('matrix-lab',MatrixLab);

  // 选择器使用短题，完整版本、原题与页码列在“位置”。
  const shortTitles=new Map([
    ['liang-wenye','文野三界之別'],['liang-guojia','國家思想變遷異同論'],['liang-xindalu','新大陸遊記'],
    ['liang-bolunzhili','伯倫知理之學說'],['liang-xzgwlj-3','新中國未來記 · 三'],['liang-kaiming','開明專制論'],
    ['liang-qingdai','清代學術概論'],['zhang-kuangmiu-dated','客帝匡謬 · 署年'],['zhang-kuangmiu-nodate','客帝匡謬 · 删署年'],
    ['zhang-kedi-1900','客帝 · 初刻'],['zhang-jianlun','檢論'],
    ['inoue-1912-p82','再版 · 1912'],['inoue-1918-p83','增訂本 · 1918'],['inoue-1928','新修本 · 1928'],
    ['datsuaron-genpo','脫亞論 · 原报'],['datsuaron-punct','脫亞論 · 句读'],['fukuzawa-zenshu-10-238','脫亞論 · 全集'],
    ['fukuzawa-minjo','民情一新'],['fukuzawa-teishitsu','帝室論']
  ]);
  const catalogue=new Map(window.W9_PUBLIC.packs.flatMap(p=>p.entries.map(x=>[x.id,{...x}])));
  function matchesOriginal(x){
    const old=catalogue.get(x.id);
    return old && ['title','person','date_kind','written_date','written_date_end'].every(k=>old[k]===x[k]);
  }
  function sourceLabel(x,j){
    const title=matchesOriginal(x)&&shortTitles.get(x.id);
    const label=title?`${x.person} ${title}`:x.title;
    return `${j+1} · ${Array.from(label||'').length<=16?label:'长题（位置查全题）'}`;
  }
  // 只按当前包判断。条目有许可不等于本机已有录文。
  function sourceView(x){
    const allowed=x.sendable===true, text=allowed && typeof x.text==='string' && x.text.trim()?x.text:'';
    const position=[x.page?.system==='无'?'':x.page?.system,x.page?.value].filter(Boolean).join(' · ')||'位置待核';
    const date=[x.written_date,x.written_date_end].filter(Boolean).join(' 至 ')||'待核';
    let when=`${x.date_kind||'时间标记'} ${date}`;
    if(matchesOriginal(x)){
      if(x.id==='zhang-kuangmiu-dated')when='署年 1900 · 约 1903 脱稿 · 1904 出版';
      if(x.id==='liang-xindalu')when='约 1903 年底写作 · 1904 刊行';
    }
    const flag=allowed?(text?'可送模型 · 有正文':'可送模型 · 缺正文'):'不可送模型';
    const identity=`${x.person||'人物未填'} · ${x.title||'题名待核'}`;
    const content=!allowed?'不可送模型：只显示页码等书目信息。':text||'当前材料只有书目。须另核录文是否可得。';
    const cite=x.citation==='同上' && matchesOriginal(x) && x.id==='zhang-kuangmiu-nodate'?'《章太炎全集》第三卷（上海人民出版社，1984），《客帝匡謬》末段，删署年对照。':x.citation;
    const basis=x.sendable_basis==='同上'?'原表标“同上”，请按同一版本核对前条。':x.sendable_basis;
    return {flag,allowed,identity,parts:[
      ['材料与位置',`${identity}\n${position}\n${when} · 第 ${x.layer||'？'} 层`],
      [text?x.text_kind||'正文':'正文状态',content],
      ['版本与出处',[cite||'版本待核',x.written_date_raw].filter(Boolean).join(' · ')],
      ['许可依据',basis||'未记录依据，请先核原件。']
    ]};
  }
  function resourceList(kind){return RES.map((r,i)=>[i,r[0]]).filter(([i])=>!kind||RES[i][7]===kind);}
  const routes=['D05','D03','D03','D18','D16','D17','D17','D11','D10','D14','D19','D10','D14'];
  // D26 以条目号定位，不能用全表行号代替包内序号。只在本次查阅中试选这一条。
  function locateSource(id,packs=Mat.packs()){
    for(const pack of packs){
      const item=pack.entries.findIndex(x=>x.id===id);
      if(item!==-1)return {pack:pack.id,item};
    }
    return null;
  }
  function timeLookup(gate,id,where){
    const {s,key}=gate;
    // 独立存储键也隔离书目分段和临时修改。退出时恢复原对象，保留尚未落盘的状态。
    gate.key='page/D26/lookup';
    gate.s={...gate.defaults(),...where,tp:s.tp,sel:[id],permissions:where.pack===s.pack?{...s.permissions}:{}};
    gate.classList.add('ap-lookup');
    gate.render();
    return ()=>{
      store.del(gate.key);
      gate.key=key;
      gate.s=s;
      gate.classList.remove('ap-lookup');
      gate.render();
    };
  }
  const editions=[['datsuaron-genpo','原报翻刻'],['datsuaron-punct','句读本'],['fukuzawa-zenshu-10-238','岩波全集']];
  function parallelText(es,current){
    if(!editions.some(([id])=>id===current.id) || !matchesOriginal(current))return '';
    // 取本机当前版本和许可。缺件、异题及位置有变时不套用原表的页码。
    const rows=editions.map(([id,title],i)=>{
      const x=es.find(y=>y.id===id);
      if(!x || !matchesOriginal(x))return '';
      const {system,value}=x.page||{};
      const at=system==='原书页' && /^\d{1,5}$/.test(value)?'原书页 '+value:
        system==='电子文本段落' && value==='全文'?'电子全文':'另查位置';
      const open=x.sendable===true;
      const kind=!open?'仅书目':typeof x.text==='string'&&x.text.trim()?'有正文':'缺正文';
      return `<button type="button" data-k="edition${i}" aria-pressed="${id===current.id}">
        <b>${title}</b><span>${at}</span><strong class="${open?'ap-mark':'ap-stop'}">${open?'可送':'禁送'} · ${kind}</strong></button>`;
    }).join('');
    return `<div class="ap-editions" role="group" aria-label="《脫亞論》版本、位置、发送许可与正文">${rows}</div>`;
  }
  class ResLab extends Lab {
    defaults(){return {tab:0,src:null,res:0,kind:'',panel:0,n:0};}
    render(){
      const s=this.s, es=Mat.entries(), tab=idx(s.tab,2);
      const choices=resourceList(s.kind),i=choices.some(([i])=>i===s.res)?s.res:choices[0][0];
      const source=es.find(x=>x.id===s.src)||es[0], pos=es.indexOf(source);
      const bar=`<div class="ap-bar">${tabs(['史料包','练习资源'],tab)}
        <small>${tab?'扩充丁二':'扩充丁一'}</small></div>`;
      let body;
      if(!tab && source){
        const view=sourceView(source), parallel=parallelText(es,source);
        const panel=idx(s.panel,4), [label,raw]=view.parts[panel];
        const parts=panel===0&&Array.from(raw).length<=95?[raw]:blocks(raw,parallel?64:88,panel===1);
        const n=s.n=idx(s.n,parts.length);
        body=`<div class="ap-pair ap-source">
          <div class="ap-list">
            <small>同 D09　/　${pos+1} / ${es.length}</small>
            ${select('src','选择史料',es.map((x,j)=>[x.id,sourceLabel(x,j)]),source.id)}
            <div class="ap-line">${btn('older','上一条')}${btn('newer','下一条')}${jump('D09','查时点 ↗')}</div>
            ${parallel||`<strong class="ap-flag ${view.allowed?'':'ap-stop'}">${view.flag}</strong>`}
          </div>
          <div class="ap-detail">
            <div class="ap-line">${['位置','正文','出处','许可'].map((t,j)=>btn('panel'+j,t,j===panel)).join('')}</div>
            <small>${esc(label)}${panel!==0?' · 第 '+(pos+1)+' 条':''}</small>
            <p class="ap-text">${esc(parts[n])}</p>
            ${parts.length>1?pageButtons(n,parts.length):''}
          </div></div>`;
      }else if(tab){
        const [name,url,qr,license,detail,task,note]=RES[i], kinds=['',...new Set(RES.map(r=>r[7]))];
        body=`<div class="ap-pair ap-res">
          <div class="ap-list">
            <div class="ap-line">${kinds.map((v,j)=>btn('kind'+j,v||'全部',v===s.kind,`data-kind="${v}"`)).join('')}</div>
            ${select('res','选择资源',choices,i)}
            <small>许可记录　${esc(license)}　·　${choices.length} 项可选</small>
            ${jump(routes[i],'回 '+routes[i]+' 看相关演示 ↗')}
          </div>
          <div class="ap-detail">
            <h2>${esc(name)}</h2>
            <p>${esc(detail)}</p><p class="ap-mark">${esc(task)}</p>
            <div class="ap-qr"><div>${note?`<p class="ap-stop">${esc(note)}</p>`:''}
            <a href="${esc(url)}" rel="noopener noreferrer" target="_blank">访问原页 ↗　${url.split('/')[2]}</a></div>
            ${qr?`<img src="assets/qr/${qr}" alt="${esc(name)} 二维码">`:''}</div>
          </div></div>`;
      }else body='<p>尚无史料。可从顶栏导入。</p>';
      rerender(this,`<div class="ap">${bar}${body}</div>`);
    }
    onChange(e){
      const {k}=e.target.dataset;
      if(k==='src')this.set({src:e.target.value,n:0});
      if(k==='res')this.set({res:+e.target.value});
    }
    onClick(e){
      const k=action(e);if(!k)return;
      if(k==='jump' && !this.s.tab){
        const id=this.querySelector('[data-k=src]').value;
        const where=locateSource(id);
        if(!where)return this.render();
        this.closest('deck-container').visit('D09',e.target.closest('button'),
          slide=>timeLookup(slide.querySelector('gate-lab'),id,where));
        return;
      }
      if(visit(this,e))return;
      if(k.startsWith('tab'))return this.set({tab:+k.at(-1)});
      if(k.startsWith('edition'))return this.set({src:editions[+k.at(-1)][0],n:0});
      if(k.startsWith('panel'))return this.set({panel:+k.at(-1),n:0});
      if(k.startsWith('kind')){
        const kind=e.target.dataset.kind;
        return this.set({kind,res:resourceList(kind)[0][0]});
      }
      if(k==='older'||k==='newer'){
        const es=Mat.entries(), i=Math.max(0,es.findIndex(x=>x.id===this.s.src));
        return this.set({src:es[(i+(k==='older'?-1:1)+es.length)%es.length].id,n:0});
      }
      if(k==='prev'||k==='next')this.set({n:step(this.s.n,k)});
    }
  }
  register('res-lab',ResLab);

  const filled=v=>typeof v==='string' && !!v.trim();
  const words=doc=>doc.categories.flatMap(c=>c.terms);
  function validate(doc){
    const fail=()=>{throw Error('请核对分组、词条、正文及回链。');};
    if(!Array.isArray(doc?.categories)||!doc.categories.length||
      ('intro' in doc && typeof doc.intro!=='string')||
      ('previous' in doc && (!Array.isArray(doc.previous)||!doc.previous.every(filled))))fail();
    const seen=new Set();
    for(const cat of doc.categories){
      if(!filled(cat?.label)||!Array.isArray(cat.terms))fail();
      if(!cat.terms.length && cat.label!=='前几周已讲、本讲继续使用的概念')fail();
      for(const t of cat.terms){
        if(!filled(t?.term)||seen.has(t.term.trim())||typeof t.en!=='string'||
          !Array.isArray(t.paragraphs)||!t.paragraphs.every(filled)||
          !t.fields||typeof t.fields!=='object'||Array.isArray(t.fields)||
          Object.entries(t.fields).some(([k,v])=>!Object.hasOwn(window.Deck.FIELD_LABEL,k)||typeof v!=='string')||
          (!t.paragraphs.length && !Object.values(t.fields).some(filled))||
          ('formula' in t && typeof t.formula!=='boolean')||
          (t.first_slide!==undefined && (!window.Deck.pageById(t.first_slide)||t.first_slide==='D27')))fail();
        seen.add(t.term.trim());
      }
    }
    if(!seen.size)fail();
    return doc;
  }
  function entries(doc,group,q){
    const query=q.trim().toLowerCase();
    return doc.categories.flatMap((c,i)=>group!==-1 && group!==i?[]:c.terms.filter(t=>
      [t.term,t.en,...Object.values(t.fields),...t.paragraphs].join(' ').toLowerCase().includes(query)));
  }
  function sections(t){
    const f=t.fields;
    return [['释义',t.paragraphs.join('\n')],['原文与别称',[t.en,f.alias!==t.en?f.alias:''].filter(Boolean).join(' · ')],
      ['讲义位置',f.where],['问题',f.problem],['课堂例子',f.classroom],['易混处',f.confusion],['史学意义',f.history]]
      .flatMap(([k,v])=>blocks(v,84).map(text=>[k,text]));
  }
  function formatFormula(text){
    const expr='公式：x_(t+1) = x_t + f(x_t, u_t)';
    return esc(text).replace(expr,'<span class="ap-formula">x<sub>t+1</sub> = x<sub>t</sub> + f(x<sub>t</sub>, u<sub>t</sub>)</span>');
  }
  class ConceptTable extends HTMLElement {
    connectedCallback(){
      this.classList.add('w9-lab');
      this.def=window.Deck.DATA.glossary;
      this.msg='';
      const local=store.get('concepts',null);
      if(local)try{this.local=validate(local);}catch{this.msg='已有词表格式有误，暂读课程表。';}
      this.doc=this.local||this.def;
      this.s={q:'',group:-1,word:'',n:0,tab:0,...store.get('page/D27',{})};
      if(!this.local||this.s.builtin)this.doc=this.def;
      this.addEventListener('input',e=>{
        if(e.target.dataset.k==='q')this.set({q:e.target.value,word:'',n:0});
      });
      this.addEventListener('change',e=>this.change(e.target));
      this.addEventListener('click',e=>this.clickItem(e));
      this.render();
    }
    set(patch){
      Object.assign(this.s,patch,{builtin:this.doc===this.def});
      store.set('page/D27',this.s);this.render();
    }
    lookup(word){
      this.doc=this.def;
      this.set({group:-1,q:'',word,tab:0,n:0});
      this.querySelector('[data-k=word]')?.focus({preventScroll:true});
    }
    async change(el){
      const k=el.dataset.k;
      if(k==='group')return this.set({group:+el.value,word:'',n:0});
      if(k==='word')return this.set({word:el.value,n:0});
      if(k==='field')return this.set({n:+el.value});
      if(k!=='file'||!el.files?.length)return;
      const file=el.files[0],serial=this.serial=(this.serial||0)+1;
      try{
        const text=await file.text();
        if(serial!==this.serial)return;
        const next=validate(/\.json$/i.test(file.name)?JSON.parse(text):window.Deck.parseConceptMd(text));
        store.set('concepts',next);
        if(JSON.stringify(store.get('concepts',null))!==JSON.stringify(next))throw Error('无法写入');
        this.local=this.doc=next;
        this.msg=`已导入 ${words(next).length} 条。`;
        this.set({q:'',word:'',n:0,group:-1});
      }catch{
        this.msg='导入失败，保留原表。请核对格式、回链和存储空间。';this.render();
      }
    }
    clickItem(e){
      if(visit(this,e))return;
      const k=action(e);if(!k)return;
      const s=this.s;
      if(k.startsWith('tab'))return this.set({tab:+k.at(-1)});
      if(k==='clear')return this.set({group:-1,q:'',word:'',n:0});
      if(k==='prev'||k==='next')return this.set({n:step(s.n,k)});
      if(k==='reset'||k==='local'){
        this.serial=(this.serial||0)+1;
        if(k==='reset'){
          store.del('concepts');
          if(store.get('concepts',null)){this.msg='未能清除本机表，请核对存储权限。';return this.render();}
          this.local=null;
        }
        this.doc=this.local||this.def;
        this.msg=this.local?'已切回本机表。':'已恢复课程原表。';
        return this.set({q:'',group:-1,word:'',n:0,tab:0});
      }
      if(k==='introPrev'||k==='introNext')this.set({intro:this.s.intro+(k==='introPrev'?-1:1)});
    }
    render(){
      const s=this.s,doc=this.doc,total=words(doc).length;
      const kind=doc===this.def?'课程表':'本机表';
      const bar=`<div class="ap-bar">${tabs(['查词','导读','换表'],s.tab)}<small>${kind} · ${total} 词</small></div>`;
      let body;
      if(s.tab===2){
        body=`<div class="ap-focus">
          <h2>查阅自己的词表</h2>
          <p>选取按课程原稿格式编排的 Markdown 或 JSON。导入成功后替换本机表，顶栏查词仍用课程表。</p>
          <label class="ap-file">选择本机文件<input type="file" data-k="file" accept=".json,.md,.txt"></label>
          <div class="ap-line">${this.local && this.local!==doc?btn('local','读本机表'):''}${btn('reset','恢复课程原表')}</div>
          <small role="status">${esc(this.msg||'仅保存在当前浏览器。恢复原表会清除导入稿。')}</small></div>`;
      }else if(s.tab===1){
        const lists=[...blocks(doc.intro).map(t=>['读表',t]),...(doc.previous||[]).flatMap(x=>blocks(x).map(t=>['前几周已讲',t]))];
        if(!lists.length)lists.push(['导读','本表未附导读。']);
        const i=s.intro=idx(s.intro,lists.length);
        body=`<div class="ap-focus"><h2>${lists[i][0]}</h2><p>${esc(lists[i][1])}</p>
        <div class="ap-line">${btn('introPrev','上一段',false,i?'':'disabled')} ${i+1} / ${lists.length}
        ${btn('introNext','下一段',false,i+1<lists.length?'':'disabled')}</div></div>`;
      }else{
        if(!doc.categories[s.group]?.terms.length)s.group=-1;
        const list=entries(doc,s.group,s.q),t=list.find(x=>x.term===s.word)||list[0];
        const groups=[[-1,'全部分组'],...doc.categories.map((c,i)=>[i,c.label]).filter(([i])=>doc.categories[i].terms.length)];
        let read='<div class="ap-detail"><h2>没有匹配的概念</h2><p>换一个词，或清除搜索和分组。</p></div>';
        if(t){
          const pages=sections(t);
          const title=blocks(t.term,20);
          if(title.length>1)pages.unshift(...title.map(t=>['词名',t]));
          const n=s.n=idx(s.n,pages.length);
          const label=pages.map(([a],j)=>[j,`${j+1} · ${a}`]);
          read=`<div class="ap-detail">
            <div class="ap-line">${select('field','切换栏目',label,n)}
            ${t.first_slide?jump(t.first_slide,'首次讲解 · '+t.first_slide+' ↗'):'<small>讲解页待定</small>'}</div>
            <h2>${title.length===1?esc(t.term):'词名见首段'}</h2>
            <p class="ap-text">${formatFormula(pages[n][1])}</p>
            ${t.formula?'<small>公式按原表转录，请对照讲义。</small>':''}
            ${pageButtons(n,pages.length)}</div>`;
        }
        body=`<div class="ap-pair ap-words"><div class="ap-list">
          <div class="ap-line"><input data-k="q" aria-label="搜索概念" placeholder="中文、英文或释义" value="${esc(s.q)}">${btn('clear','清除')}</div>
          ${select('group','浏览分组',groups,s.group)}
          ${t?select('word','选择词条',list.map(t=>[t.term,t.term]),t.term):''}
          <small role="status">匹配 ${list.length} / ${total}　${t && doc===this.def?esc(t.fields.where):''}</small>
        </div>${read}</div>`;
      }
      rerender(this,`<div class="ap">${bar}${body}</div>`);
    }
  }
  register('concept-table',ConceptTable);
  window.W9.appendix={parallelText,locateSource,timeLookup,sourceLabel,sourceView,resourceList,entries,validate,sections,blocks,formatFormula};
})();
