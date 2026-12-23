/* 第七周 D10–D16 · 候选，未经教师确认。沿用原组件名、旧页号和本机记录。 */
(() => {
  'use strict';
  const {esc, store, register, rerender} = window.Deck;
  const W=window.W7, {Pack, Evidence}=W;
  const {cbdbPerson,arr,D14_PRESETS,edtf}=window.W7L;
  const {btn,tabs,hint,label,at,chunks,pager,glossary,words,foot,packInput,deck}=window.W7Folio;
  const duo=(a,b)=>`<div class="op-duo"><section>${a}</section><section>${b}</section></div>`;
  const line=t=>`<div class="op-line">${t}</div>`;
  const big=t=>`<p class="op-quote">${t}</p>`;
  const msg=t=>`<p class="op-msg" role="status">${esc(t)}</p>`;
  const select=(k,l,opts,v)=>`<label class="rec-field">${l}<select data-k="${k}">${opts.map(([id,t])=>`<option value="${esc(id)}" ${String(id)===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const text=(k,l,v,n=12,attrs='')=>`<label>${l}<input data-k="${k}" value="${esc(v)}" maxlength="${n}" ${attrs}></label>`;
  const note=(k,v,l)=>`<label class="write">${l}<textarea data-k="${k}" rows="3">${esc(v)}</textarea></label>`;
  const page=(s,items)=>{const i=at(s.offset,items.length);return items[i]+pager('offset',i,items.length);};
  const nav=(s,opts)=>tabs('tab',opts,s.tab);
  const raw=(s,t,n=66)=>page(s,chunks(t,n).map(x=>`<p class="op-source">${esc(x)}</p>`));
  // 原换行也是识读结果。投影时每屏同时限制行数与字数，拼回时不增删空白。
  function transcript(s,t){
    const parts=[];
    let buf='',lines=1,size=0;
    for(const ch of t){
      buf+=ch;
      if(ch==='\n')lines++;
      if(++size>=105||lines>5){
        parts.push(buf);
        buf='';lines=1;size=0;
      }
    }
    if(buf)parts.push(buf);
    return page(s,parts.map(x=>`<p class="op-source">${esc(x)}</p>`));
  }
  const range=(k,lo,hi,v,l)=>`<input aria-label="${l}" type="range" data-k="${k}" min="${lo}" max="${hi}" value="${v}">`;

  // D10 同一条异称可以含几个名号。按记录计数，不按字符串次数计数。
  const ndl=['00272460','00360993','00272461','00272462'];
  const names=['一陽斎','国貞','香蝶楼','五渡亭','一雄斎','梅蝶楼'];
  const fold=t=>t.replaceAll('齋','斎').replaceAll('國','国').replaceAll('樓','楼');
  function lineage(s,p){
    const rows=ndl.map((id,i)=>{
      const r=p?.ndl?.records?.[id];
      if(!r?.altLabel)return null;
      const all=r.altLabel.map(a=>a.literalForm);
      return {id,all,i,hits:all.filter(f=>fold(f).includes(s.pick))};
    });
    if(rows.includes(null))return msg('规范档未载全，请按 Web NDL Authorities 编号复查。');
    const top=nav(s,[['graph','名号连到谁'],['list','读异称'],['count','怎么算代数']]);
    if(s.tab==='count'){
      const counts={ndl:['歌川豊国','三世','辞典按袭名次序计入先袭名的豊重。'],
        self:['国貞自称','二代','传中小字记落款。编者另按“二世にはあらず三世なり”。'],
        ichiyo:['一陽斎豊国','一世','按这一名号另计。异称原录为“一陽斎, 豊国 1世, 1786-”。']};
      const [name,no,why]=counts[s.count]||counts.ndl;
      return top+duo(label('始终是同一人 · NDL 00272461')+big('初名国貞　→　豊国')+
        tabs('count',[['ndl','规范档代数'],['self','自称'],['ichiyo','另一名号']],s.count)+
        big(name+'　<mark>'+no+'</mark>')+hint(why),
        label('『日本大百科全書』「歌川国貞」条')+
        '<p class="op-source" lang="ja">以上の理由から現在では便宜上、国貞の豊国を3世と数えている。</p>'+
        hint('教学转述 · 为便于区分，今天把国贞所袭的丰国计作三世。')+hint('コトバンク收录 · 另见 D11 印刷页 86。'));
    }
    if(s.tab==='list'){
      const r=rows[at(s.person,4)];
      return top+duo(tabs('person',rows.map(x=>[x.i,(x.i+1)+'世']),s.person)+label('Web NDL Authorities · '+r.id)+
        big('歌川, 豊国 '+(r.i+1)+'世')+hint('全部异称 '+r.all.length+' 条。着色处含“'+esc(s.pick)+'”。')+
        hint('按字串检索，齋、國、樓与斎、国、楼合查。所列保留原字。'),
        page(s,Array.from({length:Math.ceil(r.all.length/4)},(_,i)=>r.all.slice(i*4,i*4+4).map(a=>
          '<div class="op-source">'+(r.hits.includes(a)?'<mark>'+esc(a)+'</mark>':esc(a))+'</div>').join(''))));
    }
    const hits=rows.filter(r=>r.hits.length);
    const paths=hits.map(r=>`<path d="M0,100 C44,100 56,${25+50*r.i} 100,${25+50*r.i}"/>`).join('');
    return top+tabs('pick',names.map(x=>[x,x]),s.pick)+
      `<div class="family"><div>${big(esc(s.pick))}${hint('出现在 '+hits.length+' 条记录')}</div>
      <svg viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>
      <div>${rows.map(r=>btn('record:'+r.i,`豊国 ${r.i+1}世 <small>${r.id}</small>`,!!r.hits.length)).join('')}</div></div>`+
      line(hint(hits.length>1?'同一名号有几位候选。点世次，核对异称原字。':'在这四条中只见一人。点世次，核对异称原字。'));
  }

  // D11 坐标取公开页影原像素。先定位，再用去空白的字面次数区分正文和小字。
  const plates={
    ruiko:[
      ['割注','門人に讓り聟にして二代とす',85,[609,408,49,170],'“国贞”让给了门人兼女婿，传承的线索就藏在小字里。','初名國貞','俗稱角田庄藏'],
      ['按语','按るに二世にはあらず三世なり',86,[136,376,39,518],'按语开头变成“たるに”，编者的判断容易被当成传文。','たるに二世にはあらず三世なり'],
      ['条题','歌川豐國',85,[670,432,48,295],'条题所指是初名国贞的三世。题中没写代数。'],
      ['师承','豐國門人となりて',85,[380,922,43,298],'他成了丰国的门人。这个“豐國”指老师一世。'],
      ['老师','豐國も其鍛錬を驚きしと云り',85,[319,547,41,468],'据说丰国也惊叹他的功夫。这里仍指老师。'],
      ['落款','二世豐國と名書を記す',86,[130,254,51,123],'小字说他落款写二世。回到按语，看编者怎样数。'],
      ['狂歌','歌川をうたかわしくもなのり得て二世の豐國僞の豐國',86,[76,331,53,907],'歌川与“可疑”谐音。诗句质疑二世之名，谐音解读供讨论。'],
      ['月波樓','文化の頃より號す',85,[549,361,53,103],'文化年间起用此号。查小字是否仍在。'],
      ['五渡亭','蜀山人此號を送りしといふ',85,[431,361,50,145],'相传蜀山人赠此号。识读中还能辨出这条小注吗？'],
      ['袭名','師の名を繼て一陽齋豐國',86,[191,821,43,445],'继承师名，号一阳斋丰国。']
    ],
    dnsr:[
      ['足利','足利',1,[794,891,21,42],'正文另有“足利義尹”。核对“源”与“義尹”之间。','源義尹'],
      ['高國','高國',1,[748,1188,19,45],'细川民部少辅的名字在小字中。','細川民部少輔上洛'],
      ['細川政賢','細川政賢',1,[698,1126,21,75],'字串还在，位置却离开了“右馬助”。','(細川政賢'],
      ['本光院','構内本光院',1,[652,980,23,102],'这条小字注的是地点。','於武衞在所'],
      ['关白父子','政平・兼輔',1,[650,1283,22,72],'两人姓名在同一条注里。','鷹司前關白父子'],
      ['冬良','冬良',1,[602,484,21,41],'一条前关白名冬良。','一條前關白'],
      ['義興','義興',1,[553,479,20,41],'正文另有“大内義興”，须扣除。','大内左京大夫上洛'],
      ['尚順','尚順',1,[504,773,20,42],'“尾州”旁的小字补出尚顺。','畠山尾州上洛'],
      ['朔日','六月大盡丁卯朔',1,[913,500,50,158],'月初的干支读坏了。换算前先核原页。','六月秋書肆卯朔'],
      ['八日','八日、甲戌',1,[856,405,49,110],'八日还在，干支却不全。','八日、前將軍'],
      ['大樹','九州大樹入洛',1,[622,658,36,239],'称呼仍在。仅凭这几个字，不能确定所指。']
    ]
  };
  const flatten=t=>String(t).replace(/\s/g,'');
  function compare(s,p){
    const jp=s.mat==='ruiko', base=jp?'ukiyo_toyokuni3':'dnsr_9-1_p1';
    const ref=p?.teach?.reference?.[base+'_reference']||p?.teach?.inputs?.[base+'_reference'];
    const ocr=p?.teach?.inputs?.[base+'_ndlocr'];
    if(!ref||!ocr)return msg('请按馆藏号核原页。缺少转录或识读记录。');
    const list=plates[s.mat],i=at(s.spot,list.length);
    const [,target,pg,box,why,needle=target,follow]=list[i];
    const a=flatten(ref),b=flatten(ocr),out=flatten(ref.replace(/〔[^〕]*〕|（[^）]*）/g,''));
    const tally=t=>{const count=h=>h.split(t).length-1;return [count(out),count(b)];};
    const small=jp?[0,5,7,8]:[0,1,2,3,4,5,6,7];
    const missing=small.filter(j=>{const [u,v]=tally(list[j][1]);return v<=u;}).length;
    const header=nav(s,[['scan','查页影'],['diff','核小字'],['full','读全文'],['answer','试断代']]);
    if(s.tab==='answer')return header+duo(label('课堂练习 · 两分钟')+big('一陽斎豊国画')+hint('只凭这行落款，还需要什么证据才能判断作者？'),
      note('ans',s.ans,'记下准备查的线索')+btn('clue','查考方向',s.clue)+(s.clue?hint('查作品年代、出版者、画风和同期落款，再对读规范档。'):''));
    const top=header+line(tabs('mat',[['ruiko','浮世絵類考'],['dnsr','大日本史料']],s.mat)+
      (s.tab==='full'?tabs('which',[['ref','转录'],['ocr','识读']],s.which):
        select('spot','定位',list.map(([l],j)=>[j,l]),i)));
    if(s.tab==='full')return top+label(s.which==='ref'?'目验转录 · 节录有省略':'NDLOCR-Lite · 原样分段，含邻文')+
      transcript(s,s.which==='ref'?ref:ocr);
    const [u,v]=tally(target),isNote=small.includes(i);
    const quoted=jp?'〔'+target+'〕':'（'+target+'）';
    const pos=a.indexOf(isNote?quoted:target),context=pos<0?'未见该字串':a.slice(Math.max(0,pos-6),pos+(isNote?quoted:target).length+4);
    const j=b.indexOf(needle),found=j>=0&&(!follow||b.slice(j+needle.length).startsWith(follow));
    const shown=found?b.slice(Math.max(0,j-4),j+needle.length+(follow?.length||0)+4):'请逐段核对';
    const pair=label('目验转录 · 节录')+`<p class="op-source">${esc(context).replace(esc(target),'<mark>'+esc(target)+'</mark>')}</p>`+
      label('识读回放 · 去空白')+`<p class="op-source">${esc(shown)}</p>`+hint(why);
    const score=(jp?'割注':'括注')+`缺 ${missing}／${small.length}`;
    if(s.tab==='diff')return top+duo(pair,label('小字字串 · 本段统计')+big(score)+
      hint(isNote?`“${target}”在转录正文另见 ${u} 次，识读共见 ${v} 次。${v>u?'字串有余，须查位置。':'未检出额外一次。'}`:
        `“${target}”${b.includes(target)?'在':'不在'}识读中。此项不计入小字。`)+
      hint('去空白后逐项查。识读次数大于转录正文次数，才计作检出。位置另核。'));
    const url=p.images?.[jp?'ruiko_'+pg:'dnsr_p1']?.dataUrl;
    const [x,y,w,h]=box;
    const view=s.zoom?[x-65,y-16,w+130,h+32]:[0,0,jp?1004:1201,1600];
    const image=/^data:image\/(jpeg|png);base64,/.test(url||'')?
      `<svg role="group" aria-label="页影，亦可用定位选择" viewBox="${view.join(' ')}">
        <image width="${jp?1004:1201}" height="1600" href="${esc(url)}"/>
        ${list.map(([name,,num,[a,b,c,d]],k)=>num!==pg||(s.zoom&&k!==i)?'':
          `<rect class="${k===i?'selected':''}" role="button" tabindex="0" aria-label="查${name}" data-op="spot:${k}" x="${a}" y="${b}" width="${c}" height="${d}"/>`).join('')}</svg>`:hint('页影未载入');
    return top+`<div class="op-plate"><section>${image}</section><section>
      ${line(label(jp?'印刷页 '+pg+' · PDF 页序 '+(pg-33):'本文第 1 页 · PDF 页序 29')+btn('zoom',s.zoom?'看全页':'放大'))}
      ${pair}</section></div>`;
  }

  // D12 从按名结果取编号。详档缺、字段缺与字段不符分开。
  function candidates(c){
    if(!c)return [];
    const ids=new Set(c.name_query.html_list.filter(x=>x.label==='王珪').map(x=>String(x.id)));
    return [...ids].map(id=>{
      const per=cbdbPerson(c.persons?.[id]),b=per?.BasicInfo;
      if(String(b?.PersonId)!==id||b.ChName!=='王珪')return {id,n:-1};
      const offices=arr(per.PersonPostings,'Posting').map(x=>x?.OfficeName).filter(Boolean);
      const aliases=arr(per.PersonAliases,'Alias').map(x=>x?.AliasName).filter(Boolean);
      const sources=arr(per.PersonSources,'Source');
      const wiki=sources.map(x=>String(x?.Pages||'').match(/\bQ\d+\b/)?.[0]).find(Boolean);
      const y=+b.YearBirth||0,z=+b.YearDeath||0;
      const life=y>1070||(z&&z<1070)?'不合':y&&z?'合':'缺年';
      const fields=[
        ['朝代',b.Dynasty||'未载',b.Dynasty?(b.Dynasty==='宋'?'合':'不合'):'缺项'],
        ['任官','參知政事',!offices.length?'缺项':offices.some(x=>x.includes('參知政事'))?'合':'未见'],
        ['1070 在世',(y||'?')+'–'+(z||'?'),life],
        ['异称','禹玉',!aliases.length?'缺项':aliases.includes('禹玉')?'合':'未见']
      ];
      return {id,fields,wiki,n:fields.filter(x=>x[2]==='合').length,
        detail:[['指数地址',b.IndexAddr||'未载'],['任官',offices.join('、')||'未载'],['异称',aliases.join('、')||'未载']]};
    }).sort((a,b)=>b.n-a.n);
  }
  const version=c=>String(c?.name_query?.json?.Package?.PersonAuthority?.Version||'未载');
  function linkRow(s,p){
    const c=p?.cbdb, r=candidates(c).find(x=>x.id===s.pick);
    if(!c||(!r?.fields&&s.pick!=='NIL')||!s.reason.trim())return null;
    return {text:'王珪，字禹玉，成都華陽人，後徙舒。',orig:'王珪',
      loc:`《宋史》卷三一二《王珪传》传首、熙寧三年条（维基文库录文） · CBDB person.php · ${c.queried||'日期未载'} · 头部 ${version(c)}`,
      norm:r?'CBDB '+r.id+(r.wiki?' · Wikidata '+r.wiki:''):'NIL（CBDB 库中无对应）',
      kind:'推定',reason:s.reason.trim(),locsrc:'人工标出',who:''};
  }
  function checkLink(s,p){
    const row=linkRow(s,p);
    return Evidence.rows('songshi').findIndex(r=>row&&['text','orig','loc','norm','reason','kind'].every(k=>r[k]===row[k]));
  }
  function sendLink(el,p){
    const row=linkRow(el.s,p);
    if(!row)return '请选有详档的编号或 NIL，并写明依据。';
    if(checkLink(el.s,p)>=0)return '这条判断已经在王珪传表中。';
    const rows=Evidence.rows('songshi');
    Evidence.save('songshi',[...rows,row]);
    return checkLink(el.s,p)>=0?'已送至王珪传表。':'保存失败，请先复制理由。';
  }
  function link(el,p){
    const s=el.s,c=p?.cbdb,rows=candidates(c),known=rows.filter(x=>x.fields);
    const head=nav(s,[['source','读本传'],['match','比候选'],['decide','写判断'],['nil','查 NIL'],['ver','核版本']]);
    const cite=label('《宋史》卷三一二 · 维基文库')+big('王珪，字<mark>禹玉</mark>，成都華陽人，後徙舒。')+
      hint('同传后文')+big('熙寧三年，拜<mark>參知政事</mark>。');
    const how=label('OpenRefine 手册 · Reconciling')+
      hint('教学转述 · 匹配不明确时，工具列出候选和分数，供人复查。这里按字段吻合项数排序，没有运行 OpenRefine。');
    const gate=hint('比较王珪须导入课堂包，含按名网页、接口返回和编号详档。未取记录不能据此排除。')+packInput;
    if(s.tab==='nil'){
      const doc=p?.hipe?.docs?.[0],h=doc?.sampled_pairs?.[0];
      if(!h)return head+msg('HIPE 样本未载入，无法核查。');
      return head+duo(label('HIPE-2026 · impresso 英文训练集')+big(esc(h.pers_mentions_list[0]))+
        hint(esc(doc.document_id)+' · CC BY-NC-SA 4.0')+
        tabs('guess',[['wait','材料未取'],['nil','库中无对应']],s.guess),
        s.guess?label('标注记录')+big('Wikidata　<mark>'+esc(String(h.pers_wikidata_QID))+'</mark>')+
        hint(esc(h.pers_entity_id))+
        msg(s.guess==='nil'?'与标注相符。':'看标识中的 NIL_，这条已经作出判断。')+
        hint('此例以空编号和 NIL_ 标识库中无对应。没有调取详档时不能照填。'):hint('试判这条人名的标注，再查编号和原标识。'));
    }
    if(s.tab==='source')return head+duo(cite,how+(c?btn('tab:match','核对 '+rows.length+' 个候选'):gate));
    if(!c)return head+duo(cite,gate+btn('tab:nil','用公开报纸样本辨认 NIL'));
    const counts=`同名 ${rows.length} 条 · 有详档 ${known.length} 条 · 未取 ${rows.length-known.length} 条`;
    if(s.tab==='ver'){
      const person=cbdbPerson(c.persons?.['1845']);
      const src=arr(person?.PersonSources,'Source').map(x=>String(x?.Notes||'')).find(x=>x.includes('2025'));
      return head+duo(label('person.php · 按名返回头部 Version')+big(esc(version(c)))+
        hint('查询日期　'+esc(c.queried||'未载'))+hint('引用时保留编号、接口和查询日期。'),
        label('编号 1845 · 出处备注')+(src?raw(s,src,68):hint('这份返回未检出 2025 年字样。'))+
        hint('版本字段能代表所有内容的更新时间吗？另见 D18 的卒年矛盾。'));
    }
    const selected=rows.find(r=>r.id===s.pick&&r.fields);
    if(s.tab==='decide'){
      const choice=selected?'CBDB '+esc(selected.id):s.pick==='NIL'?'NIL · 库中无对应':'尚未选定';
      return head+duo(label(esc(counts))+big(choice)+
        (selected?.wiki?hint('Wikidata '+esc(selected.wiki)):'')+
        hint('CBDB · person.php · '+esc(c.queried||'日期未载')+' · 头部 '+esc(version(c)))+
        line(btn('tab:match','回查候选')+btn('pick:NIL','选 NIL',s.pick==='NIL'))+
        hint('未取详档不能推出库中无此人。若有疑问，保留草稿。'),
        note('reason',s.reason,'理由 · 说明依据与未核范围')+line(btn('send','送入证据表')+btn('table','查王珪传表'))+
        msg(el.msg||'送表记作推定，D05、D30 可查。'));
    }
    const i=at(s.row,rows.length),r=rows[i];
    if(!r)return head+msg('未检出同名候选，请核对按名记录。');
    const left=label(counts)+select('row','按名编号',rows.map((x,j)=>[j,x.id+(x.fields?' · 可比对':' · 未取详档')]),i)+
      hint('按吻合项数排列。取宋、參知政事、1070 年在世与禹玉四项。')+
      line((r.fields?btn('pick:'+r.id,'选 '+esc(r.id),s.pick===r.id,'data-set="pick:'+esc(r.id)+'"'):'')+btn('pick:NIL','选 NIL')+btn('tab:decide','写判断'));
    const table=r.fields?`<div class="checks">${r.fields.map(([k,v,z])=>`<div><b>${k}</b><span>${esc(v)}</span><strong>${z}</strong></div>`).join('')}</div>`+
      btn('more','查看字段原值'):msg('未取此人详档，不能把空白记作不合。');
    return head+duo(left,s.more&&r.fields?select('field','原字段',r.detail.map(([k],j)=>[j,k]),s.field)+
      raw(s,r.detail[at(s.field,3)][1],56)+btn('more','返回比对'):table);
  }


  // D14 先选年号记录，再限月、验日。短条的首日未必是朔日。
  const presets=['熙寧','永正初八','永正十四','元治'];
  const patterns=[['1071','确年'],['1071-01-20','年月日'],['0638~','约 638 年'],['1071?','存疑'],['1071%','近似且存疑'],['107X','年代'],['1071/1075','区间'],['1158/..','起点已知'],['../1156','终点已知']];
  const jul=j=>W.ymd(W.julFromJdn(j)),greg=j=>W.ymd(W.gregFromJdn(j));
  const stem=j=>W.GZ[W.gzIndex(j)];
  const positive=x=>/^\d+$/.test(String(x))&&+x>0;
  const change='天保十五年十二月仅初一。初二改元弘化，格里历 1845-01-09。';
  // 29 天也可能只是一个大月中的一段。只接同一历系、月序与闰标相同、
  // JDN 连续且两端能回查相邻月的 1+29 或 29+1。其余短段仍须另核。
  function monthPart(calendar,entry,m){
    const records=calendar.months[entry[0]];
    const first=records[0]===m,last=records.at(-1)===m;
    if(m[5]===30)return {start:1};
    if(![1,29].includes(m[5]))return null;
    const starts=new Set();
    let partial=false;
    const same=x=>x[1]===m[1]&&x[3]===m[3];
    const joins=(x,y)=>x&&y&&x[4]+x[5]===y[4];
    function inspect(left,right,after){
      const a=left?.at(-1),b=right?.[0];
      if(!joins(a,b)||!same(a)||!same(b)||Math.min(a[5],b[5])>=29)return;
      partial=true;
      if(a[5]+b[5]!==30||!joins(left.at(-2),a)||!joins(b,right[1])||
        same(left.at(-2))||same(right[1]))return;
      starts.add(after?a[5]+1:1);
    }
    if(first||last)for(const [id,,country,period] of calendar.eras){
      if(id===entry[0]||country!==entry[2]||period!==entry[3])continue;
      const other=calendar.months[id];
      if(first)inspect(other,records,true);
      if(last)inspect(records,other,false);
    }
    if(!partial)return m[5]===29?{start:1}:null;
    if(starts.size!==1)return null;
    const start=[...starts][0],end=start+m[5]-1;
    const notice=[1191,1192].includes(entry[0])&&m[1]===12&&[2394940,2394941].includes(m[4])
      ?change:`本月分段。本条只收第 ${start} 至 ${end} 日。`;
    return {start,notice};
  }
  function calendar(s,p){
    const era=String(s.era).trim(),leap=s.leap===true||s.leap==='true',gz=String(s.gz).trim();
    const eras=p?.calendar?W.Cal.findEras(s.country,era):[];
    const entry=eras.find(e=>String(e[0])===String(s.eraId))||(eras.length===1?eras[0]:null);
    const r={eras,entry};
    const fail=error=>({...r,error});
    if(!positive(s.y)||!positive(s.m))return fail('年、月均须填正整数。');
    if(eras.length>1&&!entry)return fail('年号重名，请先选朝代与帝王。');
    if(entry){
      const m=W.Cal.month(entry[0],+s.y,+s.m,leap);
      if(!m)return fail('所选年号下找不到这个月，请核对年、月与闰月。');
      const part=monthPart(p.calendar,entry,m);
      if(!part)return fail('本段起讫或月长待核，请查原历后定日。');
      Object.assign(r,{first:m[4],days:m[5],...part,projected:m[6]==='P'});
    }else{
      const pr=!p?.calendar&&D14_PRESETS.find(x=>x.country===s.country&&x.era===era&&x.y===+s.y&&x.m===+s.m&&x.leap===leap);
      if(!pr)return fail(p?.calendar?'找不到年号，请核对国别与原字。':'完整历表未载入，仅可用预设月份。');
      Object.assign(r,pr.fb,{start:1,limited:true});
    }
    const {first,days,start}=r;
    if(s.d===''&&!gz)return fail('填日序或干支，即可从本月定日。');
    if(gz&&!W.GZ.includes(gz))return fail('干支不在六十甲子内。');
    if(s.d!==''&&(!positive(s.d)||+s.d<start||+s.d>=start+days))return fail('日序超出这条历表的范围。');
    const diff=(W.GZ.indexOf(gz)-W.gzIndex(first)+60)%60;
    const j=first+(s.d!==''?+s.d-start:diff);
    if(j>=first+days)return fail('本月这段没有这一干支日。');
    if(gz&&stem(j)!==gz)return fail('日序与干支不合，请回到原文核对。');
    return {...r,j,day:j-first+start};
  }
  function edt(s){
    const e=edtf(s.edtf);
    const left=select('pattern','九种写法',[['','自行输入'],...patterns.map(([v,l])=>[v,l+' · '+v])],s.edtf)+
      text('edtf','试写 EDTF',s.edtf,28)+hint('年份写足四位。约 638 年写作 0638~。中历、和历先换成格里历，原纪年另存。');
    if(!e.ok)return duo(left,msg('日期无效、起止倒置或超出本页支持的写法。')+hint('可试 107X、1071? 或 1158/..。'));
    const axis=`<div class="time-ends"><b>${e.a??'← 未定'}</b><span class="${e.qual?'uncertain':''}"></span><b>${e.b??'未定 →'}</b></div>`;
    return duo(left,label('按格里历读 · 本课示例范围')+big(esc(e.text))+msg(e.qual||'未加限定')+
      (e.a===e.b?hint('换一下问号与波浪号，比较存疑与近似。'):axis));
  }
  function dating(s,p){
    const top=nav(s,[['case','核原例'],['input','换日期'],['why','验干支'],['row','写入示例'],['edtf','EDTF']]);
    if(s.tab==='edtf')return top+edt(s);
    const r=calendar(s,p), {j,first,days,day}=r;
    const key=esc(s.era)+esc(s.y)+'年'+(s.leap?'闰':'')+esc(s.m)+'月'+(s.d?esc(s.d)+'日':'')+esc(s.gz);
    const source=r.limited?'预设月表':r.entry?esc(r.entry[3]+' · '+r.entry[4]):'';
    const firstLine=first?hint(`${r.start>1?'本段始':'朔日'} ${stem(first)} · ${jul(first)}（儒略历） · ${days} 天${r.notice?'（分段）':days===30?'（大）':'（小）'}`)+
      hint(`JDN ${first}—${first+days-1}${r.projected?' · 推算月':''}`):'';
    const result=r.error?msg(r.error):big((s.cal==='jul'?jul(j)+'（儒略历）':greg(j)+'（格里历）'))+
      hint((s.cal==='jul'?greg(j)+'（格里历）':jul(j)+'（儒略历）')+' · '+day+'日 '+stem(j));
    const both=tabs('cal',[['jul','儒略历'],['greg','格里历']],s.cal);
    const edge=r.notice?msg(r.notice):'';
    const expr=j?`(${j} − 2433191) mod 60 = ${W.gzIndex(j)} → ${stem(j)}`:'';
    if(s.tab==='input'){
      const eras=r.eras.length>1?select('eraId','同名年号',[['','请选择'],...r.eras.map(e=>[e[0],e[3]+' · '+e[4]+' #'+e[0]])],s.eraId):'';
      const opts=[...new Set(W.Cal.eras(s.country).flatMap(e=>e[1]))].map(t=>`<option value="${esc(t)}"></option>`).join('');
      const num='inputmode="numeric"';
      return top+duo(tabs('country',[['zh','中国'],['ja','日本']],s.country)+
        `<div class="date-grid">${text('era','年号',s.era,12,'list="w7-eras"')}${text('y','年',s.y,4,num)}${text('m','月',s.m,2,num)}
        ${text('gz','干支',s.gz,3)}${text('d','日',s.d,2,num)}<label><input type="checkbox" data-k="leap" ${s.leap?'checked':''}> 闰月</label></div>
        <datalist id="w7-eras">${opts}</datalist>`+eras+hint('填日或干支。同时填写时须相合。'),
        label(source||'查历表')+firstLine+both+result+edge);
    }
    if(s.tab==='why'){
      const last=j?j-60:0;
      return top+duo(label(key)+firstLine+hint('甲子为 0，相隔 60 天，干支相同。')+
        (j?`<div class="time-ends"><b>${jul(last)}</b><span>60 日</span><b>${jul(j)}</b></div>`+
        hint(`同为${stem(j)}日。前一个在本段以外，两端均按儒略历。`):''),
        label('干支序号 = (儒略日数 − 2433191) mod 60')+
        (j?hint(`本段第 ${j-first+1} 天 · ${first} + ${j-first} = ${j}`)+big(expr):msg(r.error))+
        hint('基准日 1949-10-01 为甲子日。先定月份，再取余数。')+edge);
    }
    const preset=D14_PRESETS.findIndex(x=>x.country===s.country&&x.era===s.era&&x.y===+s.y&&x.m===+s.m&&!s.leap&&String(x.d||'')===String(s.d)&&(x.gz||'')===s.gz);
    const original=[['毕沅《續資治通鑑》卷六十八',p?.texts?.xzztj_068?.lines?.[0]||'丁卯……翰林學士王珪參知政事'],
      ['『大日本史料』9-1 本文第 1 页','六月大盡丁卯朔　八日、甲戌'],
      ['『後法成寺尚通公記』卷三','十四日、庚辰、晴'],
      ['『新増補浮世絵類考』印刷页 86','元治元年子十二月十五日沒す']][preset];
    if(s.tab==='row')return top+duo(label('原值 · 照录')+big(preset===0?'熙寧三年':original?esc(original[1]):key)+
      hint(preset===0?'《宋史》卷三一二《王珪传》 · 拜參知政事':original?original[0]:'自行输入，须另记出处。'),
      label('规范值 · 推定示例')+both+result+
      (j?hint((preset===0?'据《續資治通鑑》卷六十八十二月丁卯。':'')+`${source} · DDBC 月表，日序 ${j}（JDN）。`):'')+edge);
    const choose=presets.map((l,i)=>btn('preset:'+i,l,i===preset,`data-preset="${i}"`)).join('');
    return top+`<div class="choices">${choose}</div>`+
      duo(label(original?original[0]:'自行输入')+big(preset<0?key:D14_PRESETS[preset].label)+
        (original?`<p class="op-source">${esc(original[1])}</p>`:hint('到“换日期”校对原字。'))+
        firstLine,
        both+result+(j?hint(expr):'')+edge+(preset===0?hint('十二月已经跨年。点“验干支”，看另一个丁卯为什么不合。'):''));
  }

  // D16 含首尾年。第三条从 1734 起，须区分记述的变化年和记录起点。
  const periods=[[1368,1454,'1368 年改名为建寧府'],[1455,1733,'1455 年辖境扩大'],[1734,1911,'辖境缩小后另立一条']];
  function place(s){
    const y=+s.y,valid=positive(s.y)&&y>=1360&&y<=1915;
    const index=valid?periods.findIndex(([a,b])=>a<=y&&y<=b):-1;
    const head=nav(s,[['year','按年查'],['test','验边界'],['orig','回原句']]);
    if(s.tab==='orig'){
      const cn=s.place==='cn';
      return head+duo(tabs('place',[['cn','王珪传'],['ja','大日本史料']],s.place)+
        label(cn?'《宋史》卷三一二 · 维基文库':'第九編之一 · 本文第 1 页')+
        big(cn?'王珪，字禹玉，<mark>成都華陽</mark>人':'前將軍足利義尹、<mark>和泉堺</mark>ヲ發シ')+
        hint(cn?'4.2 模型给出“今四川成都华阳地区”。':'教学转述 · 前将军足利义尹从和泉堺出发。'),
        label('选一条查证路线')+tabs('method',[['now','查今地'],['then','查当时记录']],s.method)+
        msg(!s.method?'先选一种。':s.method==='now'?'今天的位置能帮助检索，单凭它无法确定当时辖境。':
          cn?'查宋代华阳县的起止年和辖属，保留原值。尚未核定编号。':'分别查令制国和泉与当时的堺，不能直接换成今堺市。')+
        hint('隶属关系可单独变化。两处地名另查，不套用建寧府三条记录。'));
    }
    const control=line(text('y','年份',s.y,4,'inputmode="numeric"')+
      tabs('y',[1454,1455,1733,1734].map(x=>[x,x]),s.y));
    const readout=!valid?msg('请输入 1360 至 1915 之间的整数年。'):index<0?msg('这三条均未覆盖 '+y+' 年。'):
      big(`建寧府　<mark>${periods[index][0]}–${periods[index][1]}</mark>`)+hint(periods[index][2]+'。名称与类型相同，核对辖境。');
    if(s.tab==='test')return head+control+duo(label('起始年 ≤ 所查年 ≤ 终止年')+
      (valid?periods.map(([a,b],i)=>`<p class="op-source">${a} ≤ ${y} ≤ ${b}　${i===index?'<mark>是</mark>':'否'}</p>`).join(''):'')+readout,
      label('Berman 2003 · CHGIS 数据模型')+
      hint('“The first instance of Jianning Fu was valid from 1368 to 1454, and the second instance of Jianning was valid from 1455 to 1733.”')+
      hint('教学转述 · 第一条到 1454 年，第二条从 1455 年到 1733 年。讲义记 1733 年缩小，第三条从次年起算。'));
    const pct=x=>((x-1360)/555*100).toFixed(4)+'%';
    return head+control+`<div class="axis"><div class="periods">
      ${periods.map(([a,b],i)=>`<button data-op="y:${a}" aria-label="${a} 至 ${b}" aria-pressed="${i===index}" style="left:${pct(a)};width:${((b-a+1)/555*100).toFixed(4)+'%'}">${i+1}</button>`).join('')}
      ${valid?`<i style="left:${pct(y)}"></i>`:''}</div>
      ${range('slider',1360,1915,valid?y:1500,'年份滑块')}<div class="ticks"><b>1360</b><b style="left:${pct(1455)}">1455</b><b style="left:${pct(1734)}">1734</b><b>1915</b></div></div>`+
      line(readout)+line(hint('拖动年份，或点区段跳至起始年。三条记录均含首尾年。'));
  }

  function presetState(i){
    const x=D14_PRESETS[i];
    return {country:x.country,era:x.era,eraId:'',y:x.y,m:x.m,leap:false,d:x.d||'',gz:x.gz||'',p:i};
  }
  const pages=[
    [10,'shumei-lab','襲名','“一陽斎”能认出哪一位豊国？',['襲名','规范档'],
      {tab:'graph',pick:'一陽斎',person:0,count:'ndl'},el=>lineage(el.s,Pack.get()),
      'Web NDL Authorities · 2026-10-28 重取，限一至四世。初名豊重者生年有异说。'],
    [11,'ocr-loss-lab','编者与识读','谁说“二世”，谁说“三世”？',['襲名','綱文'],
      {tab:'scan',mat:'ruiko',spot:0,zoom:true,ans:'',clue:false,which:'ref'},el=>compare(el.s,Pack.get()),
      'NDL 994737、3450611 · 目验节录待核。NDLOCR-Lite d001dad，150 dpi，2026-10-24 回放。'],
    [12,'link-lab','实体链接','哪几项证据指向传中的王珪？',['实体链接','对账','NIL 实体'],
      {tab:'source',row:0,pick:'',reason:'',guess:'',more:false,field:0},el=>link(el,Pack.get()),
      '按名列候选，按编号查详档。先核记录范围，再判断能否排除其余同名者。'],
    [14,'calendar-lab','年号与干支','熙寧三年，怎么换出了 1071 年？',['年号换算','扩展日期时间格式'],
      {tab:'case',...presetState(0),cal:'jul',edtf:'0638~'},el=>dating(el.s,Pack.get()),
      'DDBC／DILA 時間規範資料庫 2012-02 · CC BY-SA 3.0，日本历据須賀隆数据。EDTF 例据美国国会图书馆。'],
    [16,'place-time-lab','历史地名','同名的建寧府，选哪条记录？',['历史地名实例','证据表'],
      {tab:'year',y:1500,place:'cn',method:''},el=>place(el.s),
      '据 Berman 2003，CHGIS 数据模型说明中的建寧府示例。这里只查文中三段。']
  ];
  class Reading extends HTMLElement{
    connectedCallback(){
      if(this.n)return;
      this.def=pages.find(x=>x[1]===this.localName);
      this.n=this.def[0];
      this.key='w7-d'+this.n;
      const old=store.get(this.key,{});
      this.s={offset:0,word:'',...this.def[5],...old};
      const s=this.s;
      if(!words[this.n].includes(s.word))s.word='';
      if(this.n===11&&!['ruiko','dnsr'].includes(s.mat))s.mat='ruiko';
      if(this.n===11&&old?.img==='86'&&old.spot==null)s.spot=1;
      if(this.n===14){
        s.leap=s.leap===true||s.leap==='true';
        if(s.edtf==='638~')s.edtf='0638~';
      }
      this.msg='';
      this.classList.add('folio','rec','identity');
      this.setAttribute('data-needs-pack','');
      this.addEventListener('click',e=>this.act(e.target.closest('[data-op]')));
      this.addEventListener('keydown',e=>{
        if(e.isComposing||e.keyCode===229)return;
        const target=e.target;
        if(target.matches('rect[data-op]')&&['Enter',' '].includes(e.key)){
          e.preventDefault();e.stopPropagation();return this.act(target);
        }
        const group=target.closest('.choices');
        if(!group||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        const a=[...group.querySelectorAll('button')];
        a[(a.indexOf(target)+a.length+(e.key==='ArrowRight'?1:-1))%a.length].click();
      });
      this.addEventListener('input',e=>{if(!e.target.matches('select,[type=file]'))this.update(e.target);});
      this.addEventListener('change',e=>{if(e.target.matches('select'))this.update(e.target);});
      this.render();
    }
    save(){store.set(this.key,this.s);}
    packChanged(){this.msg='';this.render();}
    update(t){
      const s=this.s,k=t.dataset.k,v=t.type==='checkbox'?t.checked:t.value;
      if(!k)return;
      this.msg='';
      if(k==='pattern'){if(v)s.edtf=v;}
      else if(k==='slider')s.y=v;
      else s[k]=v;
      if(k==='era')s.eraId='';
      if(k==='row')s.more=false;
      s.offset=0;
      this.save();
      if(k==='ans'||k==='reason'){
        const box=this.querySelector('.op-msg');
        if(box)box.textContent='送表记作推定，D05、D30 可查。';
        return;
      }
      if(k==='slider'){
        const panel=this.querySelector('.op-work'),holder=document.createElement('div');
        holder.innerHTML=place(s);
        // 仅替换读数，拖动中的滑块保留指针捕获。
        panel.querySelector('.periods').replaceWith(holder.querySelector('.periods'));
        for(const i of [1,3])panel.children[i].replaceWith(holder.children[i].cloneNode(true));
        return;
      }
      this.render();
    }
    act(b){
      if(!b)return;
      const s=this.s,op=b.dataset.op,[k,v]=op.split(':');
      if(k==='book')return glossary(s.word||words[this.n][0],b);
      if(k==='file')return b.parentElement.querySelector('input').click();
      if(k==='remove')return Pack.clear();
      this.msg='';
      if(k==='word')s.word=s.word===v?'':v;
      else{
        s.offset=0;
        if(k==='record'){s.person=+v;s.tab='list';}
        else if(k==='mat'){s.mat=v;s.spot=0;}
        else if(k==='spot'){s.spot=+v;s.zoom=true;}
        else if(k==='country'){s.country=v;s.eraId='';}
        else if(k==='preset')Object.assign(s,presetState(+v));
        else if(k==='place'){s.place=v;s.method='';}
        else if(k==='pick'&&this.n===12){
          if(s.pick!==v){
            s.drafts={...s.drafts,[s.pick]:s.reason};
            s.reason=s.drafts[v]||'';
          }
          s.pick=v;s.tab='decide';
        }
        else if(k==='send')this.msg=sendLink(this,Pack.get());
        else if(k==='table'){
          const table=document.querySelector('[slide-id="D05"] evidence-table');
          if(!table)return;
          const i=checkLink(s,Pack.get());
          table.mat='songshi';store.set('w7-mat','songshi');table.s.row=Math.max(0,i);table.s.view='pair';table.save();
          return deck().go('D05');
        }
        else if(['zoom','clue','more'].includes(k))s[k]=!s[k];
        else s[k]=v;
      }
      this.save();this.render();
      const targets=[...this.querySelectorAll('[data-op]')];
      (targets.find(x=>x.dataset.op===op)||this.querySelector('.choices [aria-pressed=true]'))?.focus({preventScroll:true});
    }
    render(){
      const [n,,name,title,,,body,source]=this.def,p=Pack.get();
      const credit=n===12&&p?.cbdb?`<div class="rec-credit">${line(hint('China Biographical Database · CBDB BJ 20260602 · CC BY-NC-SA 4.0 · API 2026-10-28')+btn('remove','移除课堂包'))}</div>`:'';
      rerender(this,`<header class="op-heading">${label('第七周　/　D'+n+'　·　'+name)}<h1>${title}</h1></header>
        <article class="op-work">${body(this)}</article>${foot(n,this.s,source)}${credit}`);
    }
  }
  for(const [n,tag,,,terms] of pages){
    words[n]=terms;
    register(tag,class extends Reading{});
  }
})();
