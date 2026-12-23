/* 第七周 D05–D09 · 候选，未经教师确认。 */
(() => {
  'use strict';
  const {esc,store,register,rerender,download}=window.Deck;
  const {Pack,Evidence:E}=window.W7;
  const {cbdbPerson,arr,postSummary,EvidenceTable}=window.W7L;
  const {btn,tabs,hint,label,at,chunks,pager,glossary,words,foot,packInput,deck}=window.W7Folio;
  const TEI_DEFAULT = `<pb n="1"/>
……<date when-custom="永正5-06-14" datingMethod="#wareki"
      when="1508-07-21">十四日</date>、庚辰、晴、○中略、今日<persName
  ref="#hatakeyama-hisanobu" cert="medium" resp="#ed1928">畠山尾州</persName>上洛云々、一万人計云々、

<!-- 文件另一处：人物清单 -->
<listPerson>
  <person xml:id="hatakeyama-hisanobu">
    <persName type="regularized">畠山尚順</persName>
    <persName type="variant">畠山尾州</persName>
    <note>据『大日本史料』9-1 编者括注</note>
  </person>
</listPerson>`;
  const DOCUXML = `<Date Aux="公元516年:北魏孝明帝">熙平元年</Date>
<PersonName Term="胡氏" RefId="A002046">靈太后胡氏</PersonName>`;
  /* 证据表各列 ↔ TEI 写法（讲义 @fig-tei-map）。 */
  const TEI_MAP = [
    ['persName', ['text', 'orig'], '标签包住的原文本身就是原文片段与原值'],
    ['pb', ['loc'], '<pb n="…"/> 标出页（<lb/> 标行）'],
    ['ref', ['norm'], 'ref 指向人物清单（<listPerson>）中的条目'],
    ['regularized', ['norm'], '清单里的首选名＝规范值；variant 保存异称'],
    ['when', ['norm'], 'when 写格里历标准日期（换算结果）'],
    ['when-custom', ['orig'], 'when-custom 与 datingMethod 写年号原文'],
    ['cert', ['kind'], 'cert 写判断的确定程度'],
    ['note', ['reason'], '<note> 写理由'],
    ['resp', ['who'], 'resp 写负责判断的人'],
  ];
  const D08_TYPES = ['姓名', '字', '名', '省称', '对称', '封爵', '谥号', '绰号', '官名称人', '本姓＋名', '初名', '时人称呼', '其他'];
  const D08_REF = { songshi: [['王珪', '姓名'], ['禹玉', '字'], ['珪', '省称'], ['公', '对称'], ['岐國公', '封爵'], ['文恭', '谥号'], ['三旨相公', '绰号']],
    dnsr: [['足利義尹', '名'], ['源義尹', '本姓＋名'], ['九州大樹', '时人称呼'], ['義材', '初名'], ['義稙', '名'], ['流れ公方', '绰号']] };
  const song=p=>p?.texts?.songshi_wanggui_excerpt?.text||'';
  const japan=p=>p?.teach?.reference?.['dnsr_9-1_p1_reference']||p?.texts?.dnsr_p1_excerpt?.text||'';
  const titles=['原值和规范值，怎样分栏？','读懂一条人名标注','一个人，为什么有这么多称呼？','同一个字，每次都指同一个人吗？','四个同名者，能排除哪几位？'];
  const names=['证据表','行内标注','异名同人','辨认称呼','同名异人'];
  words.push(['证据表','判断等级'],['TEI','XML','行内标注'],['规范档','实体链接'],['规范档','綱文'],['实体链接','对账']);
  const sources=[
    '本机证据表 · 与 D28、D30 共用。照录原值，改写另存规范值。',
    '讲义 1.4 教学构造 · 日记永正五年六月十四日条，『大日本史料』9-1 本文第 1 页。',
    'Web NDL Authorities 00269218 · 《宋史》卷三一二《王珪传》维基文库录文。',
    '维基文库《宋史》卷三一二选段 · 『大日本史料』9-1 本文第 1 页，PDF 页序 29。',
    '实际筛选限课堂包中的四条。姓名相同只能列为候选，缺项仍须查证。'
  ];
  const duo=(a,b)=>`<div class="op-duo"><section>${a}</section><section>${b}</section></div>`;
  const line=t=>`<div class="op-line">${t}</div>`;
  const quote=t=>`<p class="op-quote">${t}</p>`;
  const status=t=>`<div class="op-msg" role="status">${esc(t)}</div>`;
  const input=(k,l,v,ph='')=>`<label class="rec-field">${l}<input data-k="${k}" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
  const select=(k,l,opts,v)=>`<label class="rec-field">${l}<select data-k="${k}">${opts.map(([id,t])=>`<option value="${esc(id)}" ${String(id)===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const parts=(t,s,n=58,k='offset')=>{
    if(t==null||t==='')return status('此栏留空，未填写内容。');
    const a=String(t).split(/(?<=\n)/).flatMap(line=>chunks(line,n)),i=at(s[k],a.length);
    return `<div class="rec-text">${esc(a[i])||'（空）'}</div>`+pager(k,i,a.length);
  };

  // D05 按行翻阅。各材料仍按原键存八列，D03 的结构化拟答原样保留。
  const mats=[['dnsr','大日本史料'],['songshi','王珪传'],['mine','我的材料']];
  const blank=()=>({text:'',loc:'',orig:'',norm:'',kind:'未见',reason:'',locsrc:'人工标出',who:''});
  const fields=E.cols.map(([k,l])=>[k,l]);
  function parseRows(raw) {
    const rows=JSON.parse(raw);
    if(!Array.isArray(rows)||!rows.every(r=>r&&fields.every(([k])=>typeof r[k]==='string')&&E.kinds.includes(r.kind)&&E.locsrc.includes(r.locsrc)))throw Error('八列格式不符');
    return rows;
  }
  const rowNo=(s,rows)=>Math.max(0,Math.min(s.row,rows.length-1));
  function evidence(el) {
    const s=el.s,rows=E.rows(el.mat),i=rowNo(s,rows),r=rows[i];
    const head=line(tabs('mat',mats,el.mat)+select('row','行',rows.length?rows.map((_,j)=>[j,`${j+1} / ${rows.length}`]):[[0,'空表']],i)+btn('new','新增一行',null,'data-ev="add"'));
    const nav=tabs('view',[['pair','两栏对读'],['source','原文与位置'],['by','判断依据'],['io','收存']],s.view);
    if(s.view==='io'){
      const backup=el.pending;
      return head+nav+duo(label('本材料 · '+rows.length+' 行')+line(btn('csv','CSV')+btn('json','JSON')+btn('xml','TEI 片段'))+
        hint('JSON 保留八列和拟答。CSV 供对读。TEI 仅用于人名示范，须先核对原值的类型。')+
        line(btn('load','读回 JSON')+'<input type="file" data-rows hidden accept=".json,application/json">')+
        (backup?line(btn('append','追加 '+backup.length+' 行')+btn('cancel','取消')):hint('先检查格式，再确认追加。原表不变。')),
        label('调整当前表')+line((r?btn('delete','删除第 '+(i+1)+' 行'):'')+btn('reset','恢复示例'))+
        (el.arm?line(btn('confirm',el.arm==='reset'?'确认重置本表':'确认删除本行')+btn('cancel','取消')):hint('重置会替换这份材料的全部记录。可先导出备份。'))+
        status(el.msg));
    }
    if(!r)return head+nav+quote('先加一行，照录原句。')+status(el.msg);
    if(s.view==='read')return head+nav+duo(select('column','查阅列',fields,s.column)+btn('back','回到编辑'),parts(r[s.column],s,64));
    const field=k=>{
      const [,l,ph]=E.cols.find(([id])=>id===k);
      if(k==='kind'||k==='locsrc')return select(k,l,(k==='kind'?E.kinds:E.locsrc).map(x=>[x,x]),r[k]);
      const empty=k==='norm'&&['未见','不确定'].includes(r.kind);
      return `<label class="rec-cell">${l}<textarea data-c="${k}" rows="${k==='loc'?4:k==='reason'?3:2}" placeholder="${esc(empty?'可以为空（'+r.kind+'）':ph)}">${esc(r[k])}</textarea></label>`;
    };
    const work=s.view==='source'?duo(field('text')+field('orig')+hint('照录，不改字。'),field('loc')+field('locsrc')):
      s.view==='by'?duo(field('kind')+field('reason'),field('locsrc')+field('who')):
      duo(label('01　原值 · 照录')+field('orig')+field('text'),
        label('02　规范值 · 判断')+field('norm')+field('kind')+hint(['未见','不确定'].includes(r.kind)?'规范值可以留空。请在判断依据中解释。':'用理由交代从原值到规范值的依据。'));
    return head+nav+work+line(btn('read','逐栏读全')+status(el.msg||'八列随改随存，查阅长文可逐段翻读。'));
  }
  function changeRows(mat,rows,removed) {
    const th=document.querySelector('through-workbench'), state=th?.s||store.get('w7-d30',null);
    if(removed==='reset')E.reset(mat);else E.save(mat,rows);
    if(removed!=='reset'&&JSON.stringify(E.rows(mat))!==JSON.stringify(rows))return false;
    // D30 的错误标记按行号索引。删行时后一条的标记也要随行移动。
    if(removed!=null&&state?.err){
      const err={};
      for(const [key,v] of Object.entries(state.err)){
        if(!key.startsWith(mat)){err[key]=v;continue;}
        const n=+key.slice(mat.length);
        if(removed!=='reset'&&n!==removed)err[mat+(n>removed?n-1:n)]=v;
      }
      state.err=err;
      if(th?.s)th.save();else store.set('w7-d30',state);
    }
    return true;
  }
  function evAction(el,k,v) {
    const s=el.s,rows=E.rows(el.mat),i=rowNo(s,rows),a=el.arm;
    el.arm=null;
    if(k==='mat'){el.mat=v;store.set('w7-mat',v);s.row=0;s.view='pair';el.pending=null;}
    if(k==='new'){s.row=rows.length;rows.push(blank());s.view='source';el.pending=null;if(!changeRows(el.mat,rows))el.msg='保存失败，请检查浏览器存储。';}
    if(k==='view'){s.view=v;el.pending=null;}
    if(k==='read'){s.last=s.view;s.view='read';s.column=s.last==='by'?'reason':'text';}
    if(k==='back')s.view=s.last||'pair';
    if(k==='delete'||k==='reset'){el.arm=k;el.pending=null;}
    if(k==='cancel')el.pending=null;
    if(k==='confirm'&&a){
      if(a==='delete')rows.splice(i,1);
      const ok=changeRows(el.mat,rows,a==='reset'?'reset':i);
      s.row=a==='reset'?0:rowNo(s,rows);
      el.msg=ok?'已更新本表。':'未能保存。';
    }
    if(k==='append'&&el.pending){
      const ok=changeRows(el.mat,rows.concat(el.pending));
      if(ok)s.row=rows.length;
      el.msg=ok?'已追加 '+el.pending.length+' 行。':'本机存储不足，未追加。';
      el.pending=null;
    }
    const file='证据表_'+el.mat;
    if(k==='csv')download(file+'.csv',E.csv(rows),'text/csv');
    if(k==='json')download(file+'.json',JSON.stringify(rows,null,1),'application/json');
    if(k==='xml')download(file+'_TEI片段.xml',E.tei(rows),'application/xml');
  }
  // D06 完整片段共同解析。切段只改变呈现与编辑范围。
  function xmlCheck(src) {
    const doc=new DOMParser().parseFromString(`<root>${src}</root>`,'application/xml');
    const err=doc.querySelector('parsererror');
    if(!err)return '格式良好 · 浏览器只检查 XML';
    const n=err.textContent.match(/line\s+(\d+)/i)?.[1];
    return 'XML 格式错误'+(n?' · 第 '+n+' 行':'')+'。检查起止标签和引号。';
  }
  function codeParts(t){
    // 起始标签、属性和原称同段。仍按原字符拼接，不能插入换行。
    const opening=t.indexOf('<persName');
    const end=t.indexOf('\n',t.indexOf('上洛云々',opening));
    if(opening>0&&opening<130&&end>opening&&end-opening<132){
      return [t.slice(0,opening),t.slice(opening,end+1),...splitCode(t.slice(end+1))];
    }
    return splitCode(t);
  }
  function splitCode(t){
    if(!t)return [''];
    const groups=[''];
    for(const piece of t.split(/(?<=\n)/).flatMap(l=>chunks(l,96))){
      const last=groups.at(-1);
      if(last&&(last.length+piece.length>135||last.split('\n').length>3))groups.push(piece);
      else groups[groups.length-1]+=piece;
    }
    return groups;
  }
  function codeView(sketch,s){
    const docu=s.tab==='docu';
    const seen=new Set();
    const map=docu?[
      ['Date',['text','orig'],'标签内保存纪年原写法。'],['Aux',['norm'],'Aux 附加换算和时代说明。'],
      ['PersonName',['orig'],'保留原文称呼。'],['Term',['norm'],'Term 写规范名。'],['RefId',['norm'],'RefId 给出编号。']
    ]:TEI_MAP;
    // 仅用当前段可点的项作映射。换段、重载和修改代码后都重新检查。
    const byName=new Map(map.map(row=>[row[0],row]));
    const pieces=sketch.split(/(<\/?[\w:-]+|[\w:-]+(?==["'])|regularized\b)/g);
    const key=t=>t.replace(/^<\/?/,'');
    const available=pieces.map(key).filter(k=>byName.has(k));
    const last=docu?s.docPick:s.pick;
    const selected=available.includes(last)?last:available[0];
    const [,columns,help]=byName.get(selected)||['',[],'本段没有对应的标签或属性。请切换段落。'];
    const tokens=pieces.map(t=>{
      const k=key(t);
      if(!byName.has(k)||seen.has(k))return esc(t);
      seen.add(k);
      return esc(t.slice(0,t.length-k.length))+btn('pick:'+k,k,k===selected,`data-pick="${k}"`);
    }).join('');
    const output=fields.map(([k,l])=>`<li class="${columns.includes(k)?'on':''}">${l}</li>`).join('');
    return duo(label(docu?'DocuXML 1.3 · 《洛阳伽蓝记》永宁寺条':'教学构造 · 点标签或属性')+`<div class="rec-code">${tokens}</div>`,
      label(selected?'证据表 · '+esc(selected):'证据表')+`<ul class="rec-cols">${output}</ul>`+hint(esc(help)));
  }
  function tei(el,p){
    const s=el.s,nav=tabs('tab',[['tei','TEI'],['edit','改代码'],['docu','DocuXML'],['rec','校验记录'],['compare','取舍']],s.tab);
    if(s.tab==='compare')return nav+duo(label('反复增补的史料汇编')+quote('另列证据表')+hint('按行补充与比较。原句和位置得另存，改了底本也要回查。'),
      label('逐句校注的单篇文献')+quote('就地标注')+hint('标注随原文保存。须学会嵌套，谨防覆盖原写法、漏写标签。跨页交叉的范围另作处理。'));
    if(s.tab==='rec'){
      const t=p?.teach?.tei;
      if(!t)return nav+status('校验记录未载入。仍可检查 XML。');
      const items=[['doc1_section1-4','讲义片段加外壳'],['doc2_kuozhan8','扩充八'],['bad3','同时写 when 与 notBefore']];
      const [key,title]=items[at(s.check,3)],record=t.svrl[key];
      return nav+tabs('check',items.map(([,v],i)=>[i,v]),s.check)+duo(
        label('2026-10-27 · 回放 · tei_all P5 4.12.0')+quote('Jing 通过')+
        hint('Schematron · failed-assert '+record.failed_assert+'，successful-report '+record.successful_report)+
        hint(key==='bad3'?'报告了日期属性冲突。Jing 通过仍有可能违反另一项规则。':'记录只适用于原示例。指针是否指对人须另查。'),
        label(esc(title))+(key==='doc1_section1-4'?parts(t.docs[key],s,86):hint(esc(record.messages.join(' ')||'完整示例有独立的外壳和人物清单。')))+hint('删结束标签、把 persName 直接放进 body 的对照均被 Jing 拒绝。'));
    }
    const docu=s.tab==='docu',src=docu?DOCUXML:s.code;
    const pieces=codeParts(src),i=at(s.block,pieces.length);
    const bar=line(pager('block',i,pieces.length)+`<b data-check aria-live="polite">${esc(xmlCheck(src))}</b>`);
    if(s.tab==='edit'){
      el.before=pieces.slice(0,i).join('');el.after=pieces.slice(i+1).join('');
      return nav+bar+duo(`<label>编辑本段 · 全文一起检查<textarea data-k="code" class="rec-edit" spellcheck="false">\n${esc(pieces[i])}</textarea></label>`,
        label('对照原句')+quote('今日畠山尾州上洛云々')+line(btn('break','删掉结束标签')+btn('restore','恢复示例'))+
        hint('添加或删除后可切回 TEI 逐段核对。恢复会替换整份练习。')+status(el.msg));
    }
    return nav+bar+codeView(pieces[i],s)+hint(docu?'DocuSky 用自定标签。比较标签内的原称与 Term 所记规范名。':'永正五年六月十四日 · 儒略历 1508-07-11，格里历 1508-07-21。换算写在 when。');
  }

  // D07 规范档原值和本传补充始终分开。两个同形异读项按序号选择。
  const who=[['ndl','新井白石'],['1762','王安石'],['1845','宋王珪'],['33013','唐王珪']];
  function aliases(el,p){
    const s=el.s,r=p?.ndl?.records?.['00269218'],ndl=s.who==='ndl',per=cbdbPerson(p?.cbdb?.persons?.[s.who]);
    const nav=tabs('who',who,s.who);
    const bio=s.who==='1845'&&song(p);
    const list=ndl?(r?.altLabel||[]).map(x=>[x.literalForm,x.description||'异称',x.transcription||'']):
      arr(per?.PersonAliases,'Alias').map(x=>[x.AliasName,x.AliasType,'']);
    if(ndl&&r?.exactMatch)list.push(['对应','外部规范档','']);
    if(bio)list.push(['三旨相公','本传绰号','']);
    const gate=!ndl&&!per?line(label('CBDB '+s.who+' · 未载入别名表')+packInput):'';
    if(!list.length)return nav+duo(label('候选人')+quote(who.find(([id])=>id===s.who)[1]),gate+hint(ndl?'缺 NDL 00269218 记录。':'课堂包可查别名原值和类型。也可读新井白石的公开典拠，或看宋代王珪的本传。'));
    const i=Number.isInteger(s.slot)&&list[s.slot]?.[0]===s.pick?s.slot:Math.max(0,list.findIndex(([name])=>name===s.pick));
    const [name,type,read]=list[i],prefix=ndl?'Web NDL Authorities · 00269218':type==='本传绰号'?'《宋史》卷三一二 · 本传补充':'CBDB '+s.who+' · 别名记录';
    const examples={
      字:'字可在生前使用。还须核对年代、任官和籍贯。',諡號:'谥号在身后所加。遇到追述，先分清行文年代和事件年代。',封爵:name==='岐國公'?'本传记元丰八年封岐國公。称爵的时间能否直接当作事件时间？':'先找到受封时间，再判断文中是当时称呼还是后来追称。',
      小字:'幼时的称呼，后人也可能追记。','室名、別號':'与字分开记录，再查称呼出现的语境。',名:'这是名。比较同一写法所附的不同读音。',号:'这是号。几个不同的号指向同一个规范档入口。',异称:'这条异称没有另标类型。核对同形异读的两条记录。'
    };
    let detail=hint(examples[type]||'类型照录所选记录。');
    if(type==='外部规范档')detail=r.exactMatch.map(x=>hint(esc(String(x.uri||x).replace(/^https?:\/\//,'')))).join('');
    if(type==='本传绰号'){
      const text=song(p),j=text.indexOf('當時目為');
      detail=hint(j<0?'所选录文缺这一句。':esc(text.slice(j,j+64)))+hint('这是讥称。'+(per&&!list.some(([n,t])=>n===name&&t!==type)?'本次别名记录未收。':'这条取自本传。'));
    }
    const wall=`<div class="rec-wall choices">${list.map(([n,t,v],j)=>btn('alias:'+j,esc(n)+`<small>${esc(t==='异称'?v:t)}</small>`,i===j,`data-type="${esc(t)}"`)).join('')}</div>`;
    return nav+duo(label(ndl?esc(r.prefLabel.literalForm):esc(per?.BasicInfo.ChName||'王珪'))+wall,
      label(prefix)+quote(esc(name)+'　<mark>'+esc(type)+'</mark>')+(read?hint(esc(read)):'')+detail)+gate;
  }

  // D08 按原文位置命中，显示匹配位置时才转义。省去编者注的检索也映回原录文。
  const other=['義材','義稙','流れ公方','島公方'];
  function find(text,w,omit=false){
    const idx=[],chars=[];
    for(let i=0;i<text.length;i++){
      if(omit&&text[i]==='（'&&text.indexOf('）',i)>i){i=text.indexOf('）',i);continue;}
      idx.push(i);chars.push(text[i]);
    }
    const scan=chars.join(''),hits=[];
    if(w)for(let i=scan.indexOf(w);i!==-1;i=scan.indexOf(w,i+w.length))hits.push([idx[i],idx[i+w.length-1]+1]);
    return hits;
  }
  function excerpt(text,pair){
    const [a,b]=pair;
    return (a>21?'…':'')+esc(text.slice(Math.max(0,a-21),a))+'<mark>'+esc(text.slice(a,b))+'</mark>'+esc(text.slice(b,b+26))+(b+26<text.length?'…':'');
  }
  const notes={
    '九州大樹':'日记六月八日条。“大樹”指将军。“九州”或指从西国来，或指天下，原页未加注，尚无定说。',
    '義材':'初名。本文第 2 页引『宣胤卿記』“元義材、御改名也”。改称義尹的年份有异说。',
    '義稙':'后来之名，见 NDL 首选形。不能据此改动当时的写法。',
    '流れ公方':'后世绰号。另见“島公方”，据讲义所引辞典。','島公方':'同为后世绰号，见讲义所引辞典。',
    '源義尹':'『公卿補任』卷四十五。本姓与名之间有编者小字，试切换括注。','足利義尹':'綱文按事件发生时的名字称他。',
    '珪':'“珪、確相顧失色”中二人并列。王珪全名中的字也计入字面次数。','公':'“公能任責”是蔡確对王珪的称呼，另查封爵和绰号中的“公”。'
  };
  function naming(el,p) {
    const s=el.s,jp=s.mat==='dnsr',text=jp?japan(p):song(p),L=s.marks[s.mat];
    const nav=line(tabs('material',[['songshi','王珪传'],['dnsr','大日本史料']],s.mat)+tabs('mode',[['read','原文'],['mark','标注'],['check','对照']],s.mode));
    if(!text)return nav+status('本次录文未载入，已标内容保留。');
    const ref=D08_REF[s.mat],mine=new Map(L);
    const comparison=s.mode==='check';
    const list=comparison?[...ref,...L.filter(([w])=>!ref.some(([v])=>v===w))]:L;
    const i=at(s.item,list.length),[w='',type='']=list[i]||[],hits=find(text,w,jp&&s.omit),n=at(s.hit,hits.length);
    const source=jp?'『大日本史料』9-1 · 本文第 1 页':'《宋史》卷三一二 · 选段';
    const entry=line(`<input aria-label="输入称呼" data-k="add" value="${esc(s.add)}" maxlength="24" placeholder="输入称呼">`+btn('add','加入',null,'data-n="add|"'));
    if(s.mode==='read'){
      const a=chunks(text,74),j=at(s.fragment,a.length);
      const start=j*74;
      const spans=L.flatMap(([v])=>find(text,v,jp&&s.omit));
      let marked='';
      for(let x=0;x<a[j].length;x++){
        const on=spans.some(([a,b])=>a<=x+start&&x+start<b);
        marked+=on?'<mark>'+esc(a[j][x])+'</mark>':esc(a[j][x]);
      }
      return nav+duo(label(source)+`<p class="rec-text">${marked}</p>`+pager('fragment',j,a.length),
        label('已标 '+L.length+' 种 · 逐段查看全部命中')+entry+hint(jp?'原录文保留括注。检索时可以略去括注。':'三分钟练习。找出称呼，逐个标出类型。')+status(el.msg));
    }
    const order=select('item',comparison?'比较':'已标',list.map(([v,t],j)=>[j,`${j+1} · ${v}`]),i);
    const range=jp?tabs('omit',[[0,'含括注'],[1,'略括注']],+s.omit):'';
    const count=jp?'NDL 001247822 · '+esc(p?.ndl?.records?.['001247822']?.prefLabel?.literalForm||'缺记录'):
      `“珪”共 ${find(text,'珪').length} 处，含全名 ${find(text,'王珪').length} 处。`;
    const left=!w?label(source)+parts(text,s,60):label(`${source} · ${hits.length} 处`)+
      (hits.length?`<p class="rec-text">${excerpt(text,hits[n])}</p>`+line(`<span>第 ${hits[n][0]+1} 字起</span>`+pager('hit',n,hits.length)):
      hint(jp&&other.includes(w)?'本页外的对照材料，不计漏标。':jp&&find(text,w,true).length?'试略去括注查找。':'录文里未找到这一写法。'))+range;
    if(comparison){
      const inRef=ref.some(([v])=>v===w),outside=jp&&other.includes(w),present=mine.has(w);
      const verdict=!inRef?'参照外，另核':outside?'页外对照':!present?'漏标':mine.get(w)===type?'类型相同':'类型不同';
      return nav+duo(left,order+label(verdict+' · '+esc(w))+hint(`你的标注　${esc(mine.get(w)||'未标')}　/　参照　${inRef?esc(type):'未列'}`)+
        hint(count)+(notes[w]?hint(notes[w]):'')+hint('参照为教学拟答。'))+
        line(btn('miss','查漏标')+btn('extra','查参照外')+status(el.msg));
    }
    return nav+duo(left,entry+(L.length?order+select('type','类型',D08_TYPES.map(v=>[v,v]),type)+line(btn('unmark','移除此项')+btn('mode:check','核对本项',null,'data-set="show:1"')):hint('可先读原文，也可直接加入一个称呼。'))+status(el.msg));
  }
  function markAction(el,k,v){
    const s=el.s;
    if(k==='material'){
      s.mat=v;s.item=s.fragment=s.hit=s.offset=0;s.mode='mark';s.add='';
    }
    const list=s.marks[s.mat],ref=D08_REF[s.mat];
    if(k==='mode'){
      const old=s.mode==='check'?[...ref,...list.filter(([w])=>!ref.some(([v])=>v===w))]:list;
      const chosen=old[s.item]?.[0];
      s.mode=v;
      const next=v==='check'?[...ref,...list.filter(([w])=>!ref.some(([v])=>v===w))]:list;
      s.item=Math.max(0,next.findIndex(([w])=>w===chosen));
    }
    if(k==='omit'){s.omit=!!+v;s.hit=0;}
    if(k==='add'){
      const w=s.add.trim(),j=list.findIndex(([v])=>v===w);
      if(!w){el.msg='请先填入称呼。';return;}
      if(j>=0)el.msg='已标过，回到原项。';
      else list.push([w,'其他']);
      s.item=j>=0?j:list.length-1;s.add='';s.hit=0;s.mode='mark';
    }
    if(k==='unmark'){list.splice(s.item,1);s.item=s.hit=0;}
    if(k==='miss'||k==='extra'){
      const missing=ref.findIndex(([w])=>!(s.mat==='dnsr'&&other.includes(w))&&!list.some(([v])=>v===w));
      const j=k==='miss'?missing:list.some(([w])=>!ref.some(([v])=>v===w))?ref.length:-1;
      if(j<0)el.msg=k==='miss'?'未见漏标。':'未见参照外的称呼。';
      else {s.item=j;s.hit=0;}
    }
    s.show=s.mode==='check';
  }

  // D09 模拟题不带规范库编号。仅从已导入的四条同名记录形成送表候选。
  const ids=['33013','1845','1846','570937'];
  const mock=[
    ['甲','唐','甲县',603,661,'县尉','甲父','甲志'],
    ['乙','宋','乙县',1030,1101,'县令','乙父','乙志'],
    ['丙','宋','丙县',0,1181,'县尉','丙父','丙志'],
    ['丁','清','丁县',0,0,'','丁父','丁志']
  ].map(([id,dyn,addr,b,d,title,kin,src])=>({id,dyn,addr,b,d,office:title?[title]:[],kin:[kin],src:[src],last:0}));
  const criteria=[['dyn','朝代'],['office','任官'],['addr','指数地址'],['alive','在世年份'],['kin','亲属姓名'],['src','出处']];
  function people(p){
    if(!p?.cbdb)return mock;
    return ids.map(id=>{
      const person=cbdbPerson(p.cbdb.persons?.[id]),b=person?.BasicInfo;
      if(String(b?.PersonId)!==id||b.ChName!=='王珪')return null;
      const po=postSummary(person);
      return {id,dyn:b.Dynasty,addr:b.IndexAddr,b:+b.YearBirth||0,d:+b.YearDeath||0,
        office:po.map(x=>x.title).filter(Boolean),last:Math.max(0,...po.map(x=>Math.max(x.a,x.b))),
        kin:arr(person.PersonKinshipInfo,'Kinship').map(x=>x.KinPersonName).filter(Boolean),
        src:arr(person.PersonSources,'Source').map(x=>x.Source).filter(Boolean)};
    });
  }
  function narrow(list,s){
    let left=list;
    const steps=[];
    for(const [k,l] of criteria){
      const v=String(s[k]||'').trim();
      if(!v)continue;
      if(Array.from(v).length>16)return {error:'请收窄'+l+'检索词，最多 16 字。'};
      if(k==='alive'&&!/^[1-9]\d{0,3}$/.test(v))return {error:'在世年份须填 1 至 9999 的整数。'};
      const out=[],missing=[];
      left=left.filter(x=>{
        if(k==='alive'){
          if(!x.b||!x.d)missing.push(x.id);
          if((!x.b||+v>=x.b)&&(!x.d||+v<=x.d))return true;
          out.push(`${x.id}（${x.b||'?'}–${x.d||'?'}）`);return false;
        }
        const a=[].concat(x[k]||[]);
        if(a.some(t=>k==='dyn'?t===v:String(t).includes(v)))return true;
        out.push(`${x.id}（${!a.length?'未载':a.length===1?a[0]:a.length+' 项未命中'}）`);
        return false;
      });
      steps.push({label:l+(k==='dyn'?'＝':' ')+v,out,missing});
    }
    return {steps,left};
  }
  function result(list,s){
    const {steps,left,error}=narrow(list,s);
    if(error)return status(error);
    return label(`4 条中保留 ${left.length} 条`)+quote(left.map(x=>x.id).join('　')||'没有匹配项')+
      (steps.length?steps.map(t=>hint(esc(t.label)+'　'+(t.out.length?'滤去 '+esc(t.out.join('、')):'无人排除')+(t.missing.length?' · 生卒缺项只查已知界限':''))).join(''):
        hint('先限朝代，再加一项。任官、地址、亲属与出处按原字查找。'))+hint('未命中只表示所查字段不符或缺载。');
  }
  function draft(el,list){
    const match=narrow(list,el.query());
    if(match.error||match.left.length!==1||list===mock)return null;
    const id=match.left[0].id,why='仅比对四条。'+match.steps.map(t=>t.label).join('，')+'。所指仍待复核。';
    return {text:'王珪',loc:'CBDB 按名网页「王珪」与编号 '+id+' · 2026-10-28 API 记录',orig:'王珪',norm:'CBDB '+id,kind:'推定',reason:el.s.reason??why,locsrc:'人工标出',who:''};
  }
  function filterView(el,p){
    const s=el.s,list=people(p),practice=list===mock,q=el.query();
    const nav=tabs('panel',[['filter','筛选'],['cards','看记录'],['reason','写理由'],['study','研究例']],s.panel);
    const total=p?.cbdb?.name_query?.html_list?.filter(x=>x.label==='王珪').length;
    const heading=practice?line(label('教学构造 · 甲乙丙丁，非 CBDB')+packInput):label(`王珪 · 网页同名 ${total} 条，仅比较其中 4 条`);
    if(list.some(x=>!x))return nav+status('四条王珪记录不全，请核查 33013、1845、1846、570937。')+packInput;
    if(s.panel==='study')return nav+duo(label('徐力恒 · DH2020 摘要')+quote('约 12 万条记录，9 万个不同的官员人名')+
      hint('Digital Approaches to Name Disambiguation of Chinese Historical Figures'),
      label('地方志材料 · 教学转述')+hint('先找同地多次任官者，再跨志比对，最后用外部资料佐证。')+
      parts('Traditional Chinese naming customs pose big challenges to this, especially for the gazetteer dataset containing 0.12 million records and 90k unique names of imperial government officials.',s,98));
    if(s.panel==='cards'){
      const x=list[at(s.person,4)],k=s.field;
      const items=x[k],n=at(s.detail,items.length);
      return nav+heading+tabs('person',list.map((a,i)=>[i,a.id]),s.person)+duo(
        label(esc(x.dyn)+' · 指数地址 '+esc(x.addr||'缺'))+quote(`${x.b||'?'} — ${x.d||'?'}`)+
        hint('任官 '+x.office.length+' 项 · 亲属 '+x.kin.length+' 项 · 出处 '+x.src.length+' 项')+
        (x.d&&x.last>x.d?status(`卒后任官？卒年 ${x.d}，任官记录至 ${x.last}。回 D18 核。`):''),
        tabs('field',[['office','任官'],['kin','亲属'],['src','出处']],k)+parts(items[n]||'未载',s,44)+pager('detail',n,items.length));
    }
    if(s.panel==='reason'){
      const row=draft(el,list);
      return nav+heading+duo(result(list,q),!row?hint(practice?'构造练习只看筛选。导入课堂包后才能把唯一候选送入王珪传证据表。':'先让四条记录中恰有一条符合条件。'):
        label('王珪 → '+esc(row.norm)+' · 推定')+`<label>核对后改写理由<textarea data-k="reason" rows="3">${esc(row.reason)}</textarea></label>`+
        line(btn('send','送入证据表')+btn('table','查 D05'))+status(el.msg));
    }
    return nav+heading+duo(tabs('group',[[0,'朝代与任官'],[1,'地址与年份'],[2,'亲属与出处']],s.group)+
      criteria.slice(s.group*2,s.group*2+2).map(([k,l])=>k==='dyn'?select(k,l,[['','不限'],...['唐','宋','清'].map(v=>[v,v])],q[k]):
        input(k,l,q[k],k==='office'?(practice?'县令':'參知政事'):'不限')).join('')+
      line(btn('demo',practice?'试宋与县令':'试宋与參知政事')+btn('clear','撤去条件')),
      `<div data-result aria-live="polite">${result(list,q)}</div>`);
  }

  const renders=[evidence,tei,aliases,naming,filterView];
  const emptyQuery=()=>Object.fromEntries(criteria.map(([k])=>[k,'']));
  function restore(n,old){
    const base=[
      {view:'pair',column:'text',row:0},
      {code:TEI_DEFAULT,tab:'tei',pick:'persName',block:1,check:0,docPick:'Term'},
      {who:'ndl',pick:'',slot:0},
      {mat:'songshi',marks:{songshi:[],dnsr:[]},mode:'mark',item:0,fragment:0,hit:0,add:'',omit:false},
      {...emptyQuery(),exercise:emptyQuery(),group:0,panel:'filter',field:'office',person:0,detail:0}
    ];
    const s={offset:0,...base[n-5],...old};
    if(n===6&&s.edit){s.tab='edit';s.edit=false;}
    if(n===7&&!who.some(([v])=>v===s.who))s.who='ndl';
    if(n===8){
      if(!old?.mode&&s.show)s.mode='check';
      if(!['dnsr','songshi'].includes(s.mat))s.mat='songshi';
      for(const m of ['songshi','dnsr'])if(!Array.isArray(s.marks[m]))s.marks[m]=[];
    }
    return s;
  }
  class RecordPage extends HTMLElement {
    connectedCallback(){
      if(this.hasAttribute?.('compact'))return EvidenceTable.prototype.connectedCallback.call(this);
      this.n=5+['evidence-table','tei-lab','alias-lab','naming-lab','namesake-lab'].indexOf(this.localName);
      this.key='w7-d0'+this.n;
      this.s=restore(this.n,store.get(this.key,{}));
      this.mat=store.get('w7-mat','dnsr');
      this.classList.add('folio','rec');
      this.setAttribute('data-needs-pack','');this.setAttribute('data-onshow','');
      this.addEventListener('click',e=>{
        const b=e.target.closest('button[data-op]');
        if(b)this.act(b);
      });
      this.addEventListener('keydown',e=>{
        if(e.isComposing||e.keyCode===229)return;
        if(e.key==='Enter'&&e.target.dataset.k==='add'){e.preventDefault();this.act(this.querySelector('[data-op=add]'));return;}
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
        const group=e.target.closest('.choices');
        if(!group)return;
        e.preventDefault();e.stopPropagation();
        const a=[...group.querySelectorAll('button')],j=a.indexOf(e.target);
        a[(j+a.length+(e.key==='ArrowLeft'?-1:1))%a.length].click();
      });
      this.addEventListener('input',e=>{if(!e.target.matches('select,input[type=file]'))this.update(e.target);});
      this.addEventListener('change',e=>{
        if(e.target.matches('select'))this.update(e.target);
        if(e.target.matches('[data-rows]')&&e.target.files[0])this.load(e.target.files[0]);
      });
      this.render();
    }
    async load(file){
      const mat=this.mat;
      this.pending=null;this.arm=null;
      try {
        const rows=parseRows(await file.text());
        if(this.mat!==mat||this.s.view!=='io')return;
        this.pending=rows;
        this.msg='已核对八列，请确认材料与本表相同。';
      }catch {this.msg='无法读入，原表未改。';}
      this.render();
    }
    onShow(){if(this.n===5){this.pending=null;this.arm=null;this.msg='';this.render();}}
    packChanged(){if(this.n!==5){this.msg='';this.render();}}
    query(){return Pack.get()?.cbdb?this.s:this.s.exercise;}
    save(){store.set(this.key,this.s);}
    update(t){
      const s=this.s,k=t.dataset.k,v=t.value;
      if(this.n===5&&(t.dataset.c||['kind','locsrc'].includes(k))){
        const rows=E.rows(this.mat),row=rows[rowNo(s,rows)];
        if(!row)return;
        row[t.dataset.c||k]=v;
        const ok=changeRows(this.mat,rows);
        const notice=this.querySelector('.op-msg');
        this.msg=ok?'':'未能保存，请先复制当前输入。';
        if(notice)notice.textContent=this.msg||'已写入本机。';
      }else if(k==='code'){
        s.code=this.before+v+this.after;
        this.querySelector('[data-check]').textContent=xmlCheck(s.code);
      }else if(this.n===9&&criteria.some(([id])=>id===k)){
        this.query()[k]=v;delete s.reason;
        this.querySelector('[data-result]').innerHTML=result(people(Pack.get()),this.query());
      }else if(k==='type'){
        s.marks[s.mat][s.item][1]=v;
      }else if(k){
        s[k]=['row','item'].includes(k)?+v:v;
        if(k==='item')s.hit=0;
        if(k==='row'||k==='column'){this.arm=null;s.offset=0;}
      }
      this.save();
      if(t.tagName==='SELECT')this.render();
    }
    act(b){
      if(!b)return;
      const op=b.dataset.op,[k,v]=op.split(':'),s=this.s,p=Pack.get();
      if(k==='book')return glossary(s.word||words[this.n][0],b);
      if(k==='file')return b.parentElement.querySelector('input').click();
      if(k==='remove')return Pack.clear();
      if(k==='load'){this.arm=null;return this.querySelector('[data-rows]').click();}
      if(k==='word'){s.word=s.word===v?'':v;}
      else {
        this.msg='';
        if(k==='offset')s.offset=+v;
        else if(['hit','block','detail','fragment'].includes(k)){s[k]=+v;s.offset=0;}
        else {
          s.offset=0;
          if(this.n===5)evAction(this,k,v);
          if(this.n===6){
            if(k==='tab'){if(s.tab==='docu'&&v!=='docu')s.block=s.oldBlock||0;if(v==='docu'&&s.tab!=='docu'){s.oldBlock=s.block;s.block=0;}s.tab=v;}
            if(k==='pick')s[s.tab==='docu'?'docPick':'pick']=v;
            if(k==='check')s.check=+v;
            if(k==='break'){
              const pos=s.code.indexOf('</persName>');
              if(pos<0)this.msg='没有可删的结束标签。';
              else {s.code=s.code.replace('</persName>','');s.block=codeParts(s.code).findIndex((_,i,a)=>a.slice(0,i+1).join('').length>=pos);}
            }
            if(k==='restore'){s.code=TEI_DEFAULT;s.block=1;}
          }
          if(this.n===7){
            if(k==='who'){s.who=v;s.slot=0;s.pick='';}
            if(k==='alias'){s.slot=+v;s.pick=b.firstChild.textContent;}
          }
          if(this.n===8)markAction(this,k,v);
          if(this.n===9){
            if(k==='panel')s.panel=v;
            if(k==='group')s.group=+v;
            if(k==='field'||k==='person'){s[k]=k==='person'?+v:v;s.detail=0;}
            if(k==='demo'||k==='clear'){
              Object.assign(this.query(),emptyQuery(),k==='demo'?{dyn:'宋',office:p?.cbdb?'參知政事':'县令'}:{});
              s.group=0;delete s.reason;
            }
            if(k==='send'){
              const row=draft(this,people(p)),rows=E.rows('songshi');
              if(!row||!row.reason.trim())this.msg='请补充依据。';
              else if(rows.some(r=>r.norm===row.norm&&r.reason===row.reason&&r.loc===row.loc))this.msg='这条推定已经在表中。';
              else this.msg=changeRows('songshi',[...rows,row])?'已送至王珪传表。':'保存失败。';
            }
            if(k==='table'){
              const table=document.querySelector('[slide-id="D05"] evidence-table');
              table.mat='songshi';store.set('w7-mat','songshi');table.s.row=Math.max(0,E.rows('songshi').length-1);table.s.view='pair';table.save();
              return deck().go('D05');
            }
          }
        }
      }
      this.save();this.render();
      const buttons=[...this.querySelectorAll('[data-op]')];
      const dest=buttons.find(x=>x.dataset.op===op)||buttons.find(x=>x.dataset.op.startsWith(k+':')&&x.textContent===b.textContent)||this.querySelector('button[aria-pressed=true]');
      dest?.focus({preventScroll:true});
    }
    render(){
      if(this.compact)return EvidenceTable.prototype.render.call(this);
      const n=this.n,s=this.s,p=Pack.get();
      const credit=(n===7||n===9)&&p?.cbdb?
        line(hint('China Biographical Database · CBDB BJ 20260602 · CC BY-NC-SA 4.0 · API 2026-10-28')+btn('remove','移除课堂包')):'';
      rerender(this,`<header class="op-heading">${label('第七周　/　D0'+n+'　·　'+names[n-5])}<h1>${titles[n-5]}</h1></header>
        <article class="op-work">${renders[n-5](this,p)}</article>${foot(n,s,sources[n-5])}${credit?'<div class="rec-credit">'+credit+'</div>':''}`);
    }
  }
  for(const tag of ['evidence-table','tei-lab','alias-lab','naming-lab','namesake-lab'])register(tag,class extends RecordPage {});
})();
