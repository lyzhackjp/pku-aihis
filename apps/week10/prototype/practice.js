/* 第十周 D15–D19　候选，未经教师确认 */
(() => {
  'use strict';
  const {esc:h,register,download}=window.Deck;
  const W=window.W10,{Through:T,Mat:M,L,Model}=W,S=window.W10_STATIC;
  const {Reading,fmt,num,btn,sel,choice,edit,bar,pair,line,note,title,steps,mode,parts,panel,sourceReader}=W.reading;
  const TEI_PRESETS = {
    ems: { label: '埃姆斯两本（两本，不立底本）', a: 'ems-a', b: 'ems-b', unit: 'word', wits: [{ id: 'A', label: '阿贝肯原电，埃姆斯，1870-07-13（GHDI 德文页）' }, { id: 'B', label: '俾斯麦改定的新闻稿，1870-07-13（同上）' }], lemmas: ['', 'A', 'B'] },
    inoue: { label: '井上初稿（海後复原）对勅語成文', a: 'inoue-kaigo-draft', b: 'chokugo-seibun', unit: 'char', wits: [{ id: 'K', label: '井上毅草案（海後宗臣所定初稿，除去墨笔添改的复原）' }, { id: 'S', label: '教育勅語成文，1890-10-30' }], lemmas: ['', 'S'] },
  };
  function teiDoc(frag, preset, nlabels) {
    const m = frag.match(/^<listWit>[\s\S]*?<\/listWit>\n/), lw = m ? m[0] : '';
    const ig = (frag.match(/<interpGrp[\s\S]*?<\/interpGrp>\n/) || [''])[0];
    const body = frag.replace(lw, '').replace(ig, '');
    return `<?xml version="1.0" encoding="UTF-8"?>
<!-- 候选，未经教师确认。第十周 D18 导出（页面实时格式转换）；未用 TEI 模式验证。对齐：程序（${preset.unit === 'word' ? '词与标点' : '字'}为单位，不归一）；类别由使用者标注 ${nlabels} 处。 -->
<TEI xmlns="http://www.tei-c.org/ns/1.0">
<teiHeader>
<fileDesc>
<titleStmt><title>${h(preset.label)}：校勘记（练习）</title></titleStmt>
<publicationStmt><p>课程练习文件，不公开发布。</p></publicationStmt>
<sourceDesc>
${lw.trim()}
</sourceDesc>
</fileDesc>
<encodingDesc>
<variantEncoding method="parallel-segmentation" location="internal"/>
</encodingDesc>
${ig.trim()}
</teiHeader>
<text><body>
${body.trim()}
</body></text>
</TEI>
`;
  }
  const NOCHA = [
    ['按对计分', '一对里两句（一真一假，只差一处）都判对，才算这一对答对'],
    ['当时最好的模型', 'GPT-4o 55.8%；开放权重模型都低于随机基线 25%'],
    ['证据范围', '只需一两句 12.4%，需一个较长段落 39.7%，需综合全书 47.9%；前一类明显好于后一类'],
    ['与"大海捞针"', '同一模型在大海捞针上近乎满分，在 NoCha 只需一句证据的题上只有 59.8%'],
    ['新书', '所选小说为测试前一两年新出版，防止模型凭"记得"作答；排行榜最后更新 2025-07-18'],
  ];
  const SCOPES = [['sentence', '只需找一句'], ['passage', '需读一段'], ['global', '需前后对照']];
  const all=()=>T.get(),opt=a=>Object.fromEntries(a.map(t=>[t,t]));
  const field=(k,v,t,n=2)=>'<label>'+t+edit(k,v??'',t,n)+'</label>';
  const dots=(n,d,t)=>'<div><strong>'+n+' / '+d+'</strong>'+note(t)+bar(n,d)+'</div>';
  const scores=(x,y)=>'<div class="rd-scores">'+x+y+'</div>';
  const selectFile=label=>line(btn('pick',label)+'<input type="file" accept=".json" hidden data-restore>');
  const examples={a:'國ノ光ヲ爲セル',b:'厥ノ美ヲ濟セル',unit:'char'};
  const moved={a:'一旦緩急アレハ義勇公ニ奉シ',b:'義勇公ニ奉シ一旦緩急アレハ',unit:'char'};
  const counters={flips:0,pairHits:0,sentHits:0,sents:0,demo:null};
  const blank=()=>SCOPES.map(([scope],i)=>({pair_id:'P'+(i+1),scope,claim_true:'',claim_false:'',evidence_ref:''}));
  function exportSheet(x){
    const rows=L.stripSecrets(all().sheet,Model.secrets());
    if (x === 'json') download('w10-sheet.json', JSON.stringify(L.stripSecrets({ format: 'w10-sheet/v1', rows }, W.Model.secrets()), null, 1), 'application/json');
    if (x === 'csv') { const cols = ['row_id', 'from_page', 'run_id', 'point', 'source_ref', 'my_reading', 'model_says', 'verdict', 'confirmed', 'action', 'reason']; const q = (v) => `"${String(v == null ? '' : typeof v === 'object' ? [v.citation, v.page, v.quote].filter(Boolean).join('｜') : v).replace(/"/g, '""')}"`; download('w10-sheet.csv', '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => q(r[c])).join(','))].join('\n'), 'text/csv'); }
    if (x === 'md') download('人工智能使用情况说明_附表.md', `# 人工智能使用情况说明（附表）\n\n由第十周阅读对照单导出，${new Date().toISOString().slice(0, 10)}。\n\n| 用了什么材料 | 模型说了什么 | 我怎样核对 | 判定 | 采纳／修正／舍弃 | 理由 |\n|---|---|---|---|---|---|\n` + rows.map((r) => `| ${[[r.source_ref?.citation, r.source_ref?.page].filter(Boolean).join(' ') || r.point || '', r.model_says || '', [r.my_reading, r.source_ref?.quote ? '原文：' + r.source_ref.quote : ''].filter(Boolean).join('；'), r.verdict === '模型新见' && !r.confirmed ? '模型新见（未回原文确认）' : r.verdict || '', r.action || '', r.reason || ''].map((c) => String(c).replace(/\|/g, '｜').replace(/\n/g, ' ')).join(' | ')} |`).join('\n') + '\n\n运行记录（模型、日期、提示）见贯穿记录导出。\n');
  }
  class Practice extends Reading{
    render(){
      // 重绘时，原按钮若已消失或禁用，让方向键仍留在本页。
      const prev=document.activeElement;
      const key=this.contains(prev)&&prev.matches('button[data-k]')?prev.dataset.k:null;
      super.render();
      if(!key||document.activeElement!==document.body||prev.isConnected)return;
      const fallback=key==='replace'?'reset':'tab:'+this.tab;
      this.querySelector('button[data-k="'+fallback+'"]:not(:disabled)')?.focus({preventScroll:true});
    }
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('change',async e=>{
        if(!e.target.matches('[data-restore]'))return;
        const file=e.target.files[0];if(!file)return;
        const sheet=this.pid==='D15';
        try{
          const data=await file.text();
          if(sheet){
            const rows=L.sheetFile(data);
            if(all().sheet.length&&!confirm('用文件中的 '+rows.length+' 行替换本机对照单？'))return;
            all().sheet=rows;Object.assign(this.s,{fPage:'',fVerdict:'',rid:''});
          }else{
            const test=L.importThrough(data,M.replays(),true);
            if(!test.ok)throw Error(test.error);
            if(!confirm('用备份替换本机第十周贯穿记录？'))return;
            const r=T.import(data);if(!r.ok)throw Error(r.error);
            this.closest('deck-container').querySelector('truth-lab').permission=null;
          }
          this.message='已恢复'+(sheet?'对照单':'贯穿记录')+'，共 '+all().sheet.length+' 行笔记。';
        }catch(err){this.message='未恢复，原记录保留。'+String(err.message).slice(0,46);}
        finally{e.target.value='';this.save({tab:sheet?4:2});}
      });
    }
    sourceLine(){return '胡适致罗尔纲，1936 年　“有几分证据，说几分话。”　《师门五年记·胡适琐记》增补本，第 43 页';}
    act(k){
      const [a,b]=k.split(':'),s=this.s;
      this.message='';
      if(['tab','next','back','term','read'].includes(a))return super.act(k);
      if(a==='jump')return this.save({tab:+b});
      if(a==='pick')return this.querySelector('[data-restore]').click();
      if(this.pid==='D15')return this.sheetAction(a);
      if(this.pid==='D16'){
        if(a==='clear' && confirm('清空本浏览器的第十周贯穿记录？')){
          T.clear();this.closest('deck-container').querySelector('truth-lab').permission=null;
          this.message='贯穿记录已清空。';return this.save({tab:2});
        }
        if(a==='export'){
          try{download('w10-through.json',T.export(),'application/json');this.message='已导出贯穿记录。';}
          catch(e){this.message=e.message;}
          this.render();
        }
      }
      if(this.pid==='D17'){
        if(a==='lines'){
          const texts=[s.a??examples.a,s.b??examples.b];
          let j=0,k=0;
          panel('比对全文',()=>{
            const pages=parts(texts[j],120);
            return line(choice('which',['甲','乙'],j))+'<p class="rd-piece">'+h(pages[k])+'</p>'+steps('block',k,pages.length,'段');
          },cmd=>{if(cmd.startsWith('which:')){j=+cmd.split(':')[1];k=0;}else k+=cmd.startsWith('next')?1:-1;});
          return;
        }
        if(a==='replace')return this.save({b:(s.b??examples.b).replace('厥','國'),offsets:{}});
        if(a==='reset'||a==='move')return this.save({...(a==='move'?moved:examples),offsets:{},tab:0});
      }
      if(this.pid==='D18')return this.teiAction(a);
      if(this.pid==='D19')return this.quizAction(a,+b);
    }
    change(k,v){
      this.message='';
      if(this.pid==='D15')return this.editRow(k,v);
      if(this.pid==='D18')return this.editTei(k,v);
      if(this.pid==='D19')return this.editQuiz(k,v);
      this.save({[k]:v,offsets:{}});
    }
    get filtered(){
      const s=this.s;
      return all().sheet.filter(r=>(!s.fPage||(r.from_page||'手填')===s.fPage)&&(!s.fVerdict||(r.verdict||'待判')===s.fVerdict));
    }
    get row(){const a=this.filtered;return a.find(r=>r.row_id===this.s.rid)||a[0];}
    sheetAction(a){
      const r=this.row;
      if(a==='detail'){
        const fields=[['要点',r.point],['理解',r.my_reading],['模型的说法',r.model_says],['位置',r.source_ref?.citation],['引文',r.source_ref?.quote],['理由',r.reason],['运行编号',r.run_id],['工具记录',r.tool_record?JSON.stringify(r.tool_record):'']];
        let i=0,j=0;
        panel('笔记全文',()=>{
          const pages=parts(fields[i][1]||'尚未填写',128);
          return line(sel('detail',fields.map(x=>x[0]),i,'查看字段'))+'<p>'+h(pages[j])+'</p>'+steps('part',j,pages.length,'段');
        },(k,v)=>{if(k==='detail'){i=+v;j=0;}else j+=k.startsWith('next')?1:-1;});
        return;
      }
      if(a==='add'){
        const item=this.sendRow({from_page:'手填'});
        return this.save({rid:item.row_id,fPage:'',fVerdict:'',tab:0});
      }
      if(a==='drop'&&r&&confirm('删除选中的一条笔记？')){
        all().sheet=all().sheet.filter(x=>x!==r);return this.save({rid:''});
      }
      if(a==='import')return document.querySelector('.deck-top [data-w10-import]').click();
      if(a==='source')return sourceReader(this,L.sheetEvidence(r.source_ref,M.entries()));
      if(a==='confirm')return this.editRow('confirmed',!r.confirmed);
      if(['json','csv','md'].includes(a))exportSheet(a);
    }
    editRow(k,v){
      const r=this.row;
      if(['fPage','fVerdict','rid'].includes(k))return this.save({[k]:v,...k==='rid'?{}:{rid:''},offsets:{}});
      if(!r)return;
      if(['citation','quote','entry'].includes(k)){
        const f=r.source_ref={...r.source_ref};
        if(k==='entry'){
          f.entry_id=v||null;delete f.entry_ids;
          f.citation=M.entry(v)?.title||'';delete f.page;
        }else f[k]=v;
        if(f.quote_check)f.quote_check={threshold:f.quote_check.threshold};
      }else r[k]=v;
      if(k==='verdict')r.verdict_prefilled=false;
      if(!['reason','action','confirmed'].includes(k))r.confirmed=false;
      this.save({rid:r.row_id,...k==='verdict'?{fVerdict:''}:{}});
    }
    D15(){
      const rows=all().sheet,s=this.s,shown=this.filtered,r=this.row;
      const filters=line(sel('fPage',{'':'全部来源',...opt([...new Set(rows.map(x=>x.from_page||'手填'))])},s.fPage,'筛选来源')+
        sel('fVerdict',{'':'全部判定',...opt(['待判',...L.SHEET_VERDICTS])},s.fVerdict,'筛选判定')+
        note('选出 '+shown.length+' / '+rows.length+' 行')+btn('add','加一行'));
      if(this.tab===4)return pair(title('带入笔记')+line(btn('import','导入表格'))+selectFile('恢复对照单 JSON')+
          note('表格可补记工具、日期、文件和联网条件。恢复只替换对照单。'),
          title('带走全部 '+rows.length+' 行')+line(btn('json','JSON')+btn('csv','CSV')+btn('md','使用说明附表'))+
          note('JSON 留作恢复。导出可能包含受限引文，请留在本机。'))+note(h(this.message||'运行编号对应 D16 的备份。'));
      if(this.tab===3){
        const sum=L.sheetSummary(rows);
        return filters+title('全表计入 '+sum.total+' 行，待确认 '+sum.pending_new+' 行')+
          '<div class="pr-totals">'+L.SHEET_VERDICTS.map(v=>'<div>'+v+'　<b>'+sum.count[v]+' 行</b>　'+(sum.total?fmt(100*sum.share[v])+'%':'—')+bar(sum.count[v],sum.total)+'</div>').join('')+'</div>'+
          note('分母为全表已判且符合确认条件的行。筛选只改变选行范围。另有 '+(rows.length-sum.total-sum.pending_new)+' 行待判。');
      }
      if(!r)return filters+title(rows.length?'当前筛选没有结果':'先写下自己的五到十个要点')+
        note(rows.length?'放宽筛选，或另加一行。':'每行记一条。再读模型的摘要，看看它漏掉了什么。前面各页送来的记录也在这里。')+
        line(btn('import','导入表格')+btn('jump:4','恢复笔记'));
      const f=r.source_ref||{},idx=rows.indexOf(r),page=r.from_page||'手填';
      const top=filters+line(sel('rid',Object.fromEntries(shown.map(x=>[x.row_id,(rows.indexOf(x)+1)+' · '+(x.point||x.model_says||'待填').slice(0,15)])),r.row_id,'选择笔记')+
        (/^D(?:0[1-9]|1[0-4])$/.test(page)?'<a href="#'+page+'">'+page+' ↗</a>':note(h(page.slice(0,12))))+
        btn('detail','全文')+btn('drop','删行'));
      if(!this.tab)return top+pair(field('point',r.point,'我列的要点',3)+field('my_reading',r.my_reading,'我的理解',2),
        field('model_says',r.model_says,'模型的说法',3)+note('先列要点，再查模型有没有提到。可从“原文”查出处。'));
      if(this.tab===1){
        const q=L.sheetEvidence(f,M.entries()),refs=Object.fromEntries(M.entries().filter(x=>x.text).map(x=>[x.id,x.title||x.id]));
        const key=f.entry_ids?'@original':f.entry_id||'';
        if(f.entry_ids)refs[key]='送入时的材料组';
        if(key&&!refs[key])refs[key]='原材料未载入';
        return top+pair(line(sel('entry',{'':'选择核对材料',...refs},key,'核对材料'))+
          field('citation',f.citation??f.page,'题名与位置',1)+field('quote',f.quote,'所贴原文',2),
          title(q.missing?'待选或待载入材料':q.q?h(L.QUOTE_STATUS_ZH[q.q.status])+' · '+fmt(q.q.coverage):'可查原文')+
          (q.q?this.chunk('miss'+idx,q.q.missed.length?'未核上　'+q.q.missed.map(m=>m.text).join('、'):'核对发言人和上下文。',34):'')+
          line(btn('source','回原文',false,!!q.missing)+note(q.q?.pages.length?'原刊第 '+q.q.pages.slice(0,4).join('、')+' 页':'只核字面，归属另判')));
      }
      const fresh=r.verdict==='模型新见';
      return top+pair(title('模型的说法')+this.chunk('claim'+idx,r.model_says||'尚未填入说法。',40)+
        line(sel('verdict',{'':'待判',...opt(L.SHEET_VERDICTS)},r.verdict,'判定模型')+note(r.verdict_prefilled?'从前页预填，可改':'本人判定'))+
        (fresh?line(btn('confirm',r.confirmed?'已回原文确认':'回原文后确认',r.confirmed)+note(r.confirmed?'计入':'暂不计入')):''),
        title('我的笔记')+this.chunk('my'+idx,r.point||r.my_reading||'先补写要点。',34)+
        line(sel('action',{'':'待处理',...opt(['采纳','修正','舍弃'])},r.action,'处理笔记'))+field('reason',r.reason,'处理理由',2));
    }
    D16(){
      const t=all();
      if(!this.tab)return '<div class="pr-actions">'+S.fourActions.map(([name,id,desc],i)=>'<a href="#'+id+'"><small>0'+(i+1)+'</small><b>'+h(name)+'</b><span>'+h(desc)+'</span><b>'+id+' ↗</b></a>').join('')+'</div>';
      if(this.tab===1){
        const groups={runs:'运行记录',claims:'原子主张',timeline:'时间线',effects:'异文效果句',cellchecks:'逐格核对',namechecks:'点名核对',sheet:'对照单',packs:'导入包',truthpairs:'自拟题',labels:'标注',varlabels:'异文分类',points:'要点'};
        return title('哪些步骤留下了记录？')+'<div class="pr-count">'+Object.entries(groups).map(([k,label])=>'<div>'+label+'　<strong>'+t[k].length+'</strong></div>').join('')+'</div>'+note('另存有各页的选择和录入。回放所依赖的本机材料，恢复后可能需要重新载入。');
      }
      return pair(title('全讲备份')+line(btn('export','导出贯穿记录')+btn('clear','清空'))+
        note('导出不含接口密钥。备份可能带有受限材料、笔记和提示词，只留本机。'),
        title('恢复本机记录')+selectFile('选择贯穿记录 JSON')+note('先检查格式，再确认替换。恢复的运行结果按回放标记。'))+
        note(h(this.message||'当前对照单 '+t.sheet.length+' 行。'));
    }
    D17(){
      const s={...examples,...this.s},move=this.tab===3,{a,b,unit}=move?moved:s;
      const t=L.alignmentTrial(a,b,unit==='word');
      const tools=line(sel('unit',{char:'逐字',word:'按空格分词'},unit,'比对单位')+btn('replace','厥 → 國',false,!b.includes('厥'))+btn('reset','还原讲义')+btn('lines','全文'));
      const fields='<div class="pr-inputs">'+field('a',a,'甲',2)+field('b',b,'乙',2)+'</div>';
      if(!t)return tools+fields+title('请把每行缩到 256 个单位以内。');
      const {x,y,grid,common,bt,results}=t;
      const summary=line(title('右下角　<strong>'+bt.length+'</strong>')+this.chunk('common',common||'没有公共子序列',11));
      if(move)return pair(title('教学构造 · 调换两段次序')+note('甲　'+a)+note('乙　'+b)+line(btn('move','放入算表')),
        title('程序读成哪几处异文？')+results[0].changes.map(([k,l,r])=>line('<b>'+k+'</b>　'+h(l||r))).join('')+
        note('先后次序改变，最长公共子序列只能留下其中一段。这里没有另做移位检测。'));
      if(this.tab===2){
        const col=(r,i)=>{
          const j=this.index('op'+i,r.changes.length),v=r.changes[j];
          return title(i?'difflib 兼容模式':'最长公共子序列')+note('相同 '+r.equal+' 个单位 · 异文 '+r.changes.length+' 处')+
            (v?steps('op'+i,j,r.changes.length,v[0])+this.chunk('read'+i+j,'甲　'+(v[1]||'∅')+'\n乙　'+(v[2]||'∅'),53):note('两行相同'));
        };
        return pair(col(results[0],0),col(results[1],1))+note((JSON.stringify(results[0])===JSON.stringify(results[1])?'本次读法相同。':'本次读法不同。')+'difflib 先找相连的最长片段，再向两侧匹配。');
      }
      const i=this.index('trace',bt.path.length),[r,c]=this.tab&&bt.path.length?bt.path[i]:[x.length,y.length];
      const a0=Math.max(0,r-7),b0=Math.max(0,c-7);
      const axis=(a,j)=>a.slice(j,j+8).map(v=>'<th>'+h([...v].slice(0,2).join(''))+'</th>').join('');
      const table='<table class="pr-grid"><thead><tr><th>甲＼乙</th>'+axis(['∅',...y],b0)+'</tr></thead><tbody>'+
        grid.slice(a0,a0+8).map((row,m)=>{
          const ii=m+a0;
          return '<tr>'+axis([[ '∅',...x][ii]],0)+row.slice(b0,b0+8).map((n,j)=>{
            const jj=b0+j,path=bt.path.some(([p,q])=>ii===p&&jj===q),match=ii&&jj&&x[ii-1]===y[jj-1];
            return '<td class="'+(match?'same ':'')+(path?'path ':'')+(this.tab&&ii===r&&jj===c?'now':'')+'">'+n+'</td>';
          }).join('')+'</tr>';
        }).join('')+'</tbody></table>';
      const cap=note('甲行 '+a0+'–'+Math.min(x.length,a0+7)+' · 乙列 '+b0+'–'+Math.min(y.length,b0+7)+'　深色取字，浅色回溯'+(unit==='word'?'。词头显示两字。':''));
      const how=!r||!c?'有一边为空，边界值为 0。':x[r-1]===y[c-1]?
        '两项相同，取左上格 '+grid[r-1][c-1]+' ＋ 1 ＝ '+grid[r][c]+'。向左上退一格。':
        '两项不同，取上格 '+grid[r-1][c]+' 与左格 '+grid[r][c-1]+' 的较大值。'+(grid[r-1][c]===grid[r][c-1]?'相等时先向上退。':grid[r-1][c]>grid[r][c-1]?'向上退。':'向左退。');
      const trace=(bt.path.length?steps('trace',i,bt.path.length,'步'):'')+title('甲 '+r+'　乙 '+c)+this.chunk('units'+i,(x[r-1]||'∅')+' ／ '+(y[c-1]||'∅'),20)+note(how)+note('到第 0 行或第 0 列即止。将取出的单位倒过来读。');
      return pair(table+cap,this.tab?trace:tools+fields+summary+note('按原顺序取相同的单位，可以不相连。'));
    }
    tei(){
      const s=this.s,key=s.preset||'ems',p=TEI_PRESETS[key],a=M.text(p.a),b=M.text(p.b);
      if(!a||!b)return {key,p};
      const res=L.align(a,b,{unit:p.unit,algorithm:'difflib'}),i=num(s.at??(key==='ems'?15:0),res.variants.length),v=res.variants[i];
      const cats=s.cats||S.emsCategories.map(([id,label])=>({id,label,definition:''})),labels=s.labels?.[key]||{};
      const bad=Object.values(labels).find(id=>!cats.some(c=>c.id===id));
      const frag=L.toTEI(res,a,p.wits,{lemma:s.lemma,categories:cats.map(c=>({id:c.id,label:c.label+(c.definition?'：'+c.definition:'')})),labels});
      const count=res.variants.filter(x=>labels[x.variant_id]).length;
      const doc=teiDoc(frag,p,count);
      const error=bad?'未定义类别 '+bad+'，请补回或改判。':!p.wits.every(w=>frag.includes('xml:id="'+w.id+'"'))?'缺少本子声明。':
        new DOMParser().parseFromString(doc,'application/xml').querySelector('parsererror')?'XML 不能解析，请检查录入文字。':'';
      return {a,b,p,key,res,i,v,cats,labels,frag,count,doc,error};
    }
    editTei(k,value){
      const {key,v,cats,labels}=this.tei();
      if(k==='preset')return this.save({preset:value,lemma:'',at:value==='ems'?15:0,offsets:{}});
      if(k==='category'){
        const cur={...labels};if(value)cur[v.variant_id]=value;else delete cur[v.variant_id];
        return this.save({labels:{...this.s.labels,[key]:cur},offsets:{}});
      }
      if(k==='definition'||k==='label'){
        const i=num(this.s.cat,cats.length);
        return this.save({cats:cats.map((c,j)=>j===i?{...c,[k]:value}:c)});
      }
      this.save({[k]:['at','cat'].includes(k)?+value:value,offsets:{}});
    }
    teiAction(k){
      const s=this.s,{v,cats,labels,doc,key,error}=this.tei();
      if(k==='xml'&&doc&&!error)return download('w10-'+key+'.tei.xml',doc,'application/xml');
      if(k==='addcat'){
        const id=(s.newId||'').trim();
        if(!L.validCat(id)||cats.some(c=>c.id===id)){this.message='标识重复、被占用或不合格式。';return this.render();}
        return this.save({cats:[...cats,{id,label:s.newLabel?.trim()||id,definition:''}],newId:'',newLabel:'',cat:cats.length});
      }
      if(k==='delete')return this.save({cats:cats.filter((_,j)=>j!==num(s.cat,cats.length)),cat:0});
      if(k==='transfer'){
        const next={...labels};let n=0;
        for(const [id,label] of Object.entries(T.pageState('D09').mine||{})){
          const c=cats.find(c=>c.label===label);if(c){next[id]=c.id;n++;}
        }
        this.message='按类别名称取到 '+n+' 处。';
        return this.save({labels:{...s.labels,ems:next}});
      }
      if(k==='locate')return this.save({tab:0});
      if(k==='context'){
        let j=0;
        const {a,b,p}=this.tei();
        let cursor=0;
        const side=(text,span,w)=>{
          if(!span)return title(h(w.label))+note('此本无对应读文。');
          const blocks=parts(text.slice(...span),82);
          return title(h(w.label))+'<p>'+(cursor?'':h(text.slice(Math.max(0,span[0]-32),span[0])))+'<mark>'+h(blocks[cursor])+'</mark>'+
            (cursor===blocks.length-1?h(text.slice(span[1],span[1]+32)):'')+'</p>'+steps('block',cursor,blocks.length,'段');
        };
        panel('原文位置 · '+v.variant_id,()=>line(choice('wit',p.wits.map(w=>w.id),j))+side(j?b:a,j?v.b_span:v.a_span,p.wits[j]),k=>{if(k.startsWith('wit:')){j=+k.split(':')[1];cursor=0;}else cursor+=k.startsWith('next')?1:-1;});
      }
    }
    D18(){
      const s=this.s,{key,p,v,i,res,cats,labels,frag,error,count}=this.tei();
      const top=sel('preset',{ems:'埃姆斯两本',inoue:'井上草案与成文'},key,'选择两本');
      if(!res)return line(top)+title('草案录文未载入')+note('从材料说明载入获准使用的本机包，或切回埃姆斯两本。');
      if(!v)return line(top)+title('此组没有异文。');
      const id=v.variant_id,lab=labels[id];
      const head=line(top+sel('at',res.variants.map(w=>w.variant_id+' · '+w.op),i,'选择异文')+
        sel('category',{'':'未分类',...(lab?{[lab]:'缺定义 · '+lab}:{}),...Object.fromEntries(cats.map(c=>[c.id,c.label||c.id]))},lab||'','类别')+
        sel('lemma',Object.fromEntries(p.lemmas.map(x=>[x,x?'底本 '+x:'不立底本'])),s.lemma||'','底本'));
      const msg=note(h(this.message||error||(key==='ems'&&s.lemma?'内部报告和新闻稿用途不同。立底本只为演示 lem。':'已分类 '+count+' / '+res.variants.length+' 处。')));
      if(!this.tab){
        const side=(j,t,span)=>title(p.wits[j].id+'　'+(span?'['+span.join(', ')+')':'无对应文字'))+this.chunk('wit'+j,t||'∅',60);
        return head+pair(side(0,v.a_text,v.a_span),side(1,v.b_text,v.b_span))+
          line(btn('context','回两本原文')+(key==='ems'?btn('transfer','取 D09 分类'):'')+note('字符偏移从 0 起，不含右端。'))+msg;
      }
      if(this.tab===1){
        const app=frag.match(/<app [\s\S]*?<\/app>/g)[i];
        return head+pair(title(id+' · '+v.op)+this.chunk('read',v.a_text+' → '+v.b_text,48)+line(btn('locate','回到 '+id)),
          title('TEI · 平行分段')+'<div class="pr-code">'+this.chunk('app',app,99)+'</div>')+
          note('app 记一处异文，rdg 记读法，wit 指向本子。lem 标底本读法，ana 指向类别。')+msg;
      }
      if(this.tab===2){
        const c=cats[num(s.cat,cats.length)];
        return pair((c?line(sel('cat',cats.map(c=>c.id),num(s.cat,cats.length),'类别标识')+btn('delete','删除类别'))+field('label',c.label,'名称',1)+field('definition',c.definition,'定义') :title('还没有类别')),
          title('增列类别')+field('newId',s.newId,'标识，如 Shift',1)+field('newLabel',s.newLabel,'新类别名称',1)+line(btn('addcat','加入定义表')))+msg;
      }
      return pair(title('本子声明 · listWit')+this.chunk('wits',frag.split('</listWit>')[0]+'</listWit>',100),
        title('类别声明 · interpGrp')+this.chunk('defs',frag.match(/<interpGrp[\s\S]*?<\/interpGrp>/)[0],80)+
        line(btn('xml','导出 TEI',false,!!error))+note('已检查 XML 能否解析，未做 TEI 模式验证。'))+msg;
    }
    quiz(){
      const s={...counters,k:2,strat:'random',pairs:blank(),seed:7,verdicts:{},doc:'',preset:'deepseek',...this.s};
      const sc=L.trialScore(s.pairs,s.seed,s.verdicts);
      const approved=this.permission===this.s&&this.s.okSend;
      const can=sc.ready&&s.doc.trim()&&approved&&Model.state().mode==='live'&&!this.waiting;
      return {s,sc,approved,can};
    }
    editQuiz(k,v){
      const {s}=this.quiz();
      if(k==='strat'||k==='k')return this.save({...counters,[k]:k==='k'?+v:v});
      if(k==='okSend'){this.permission=v?this.s:null;return this.save({okSend:v});}
      if(k==='preset'||k==='doc')return this.save({[k]:v,okSend:false,verdicts:{},runId:null,vsrc:''});
      const i=num(s.question,3);
      return this.save({pairs:s.pairs.map((p,j)=>j===i?{...p,[k]:v}:p),verdicts:{},runId:null,vsrc:'',okSend:false});
    }
    async quizAction(a,b){
      const {s,sc,can}=this.quiz();
      if(a==='flip'){
        const r=L.guessTrial(s.k,s.strat==='allTrue',b);
        return this.save({demo:r.rows.slice(0,4),flips:s.flips+b,sents:s.sents+b*s.k,pairHits:s.pairHits+r.full,sentHits:s.sentHits+r.hits});
      }
      if(a==='zero')return this.save(counters);
      if(a==='question'||a==='study')return this.save({[a]:b,offsets:{}});
      if(!sc.ready)return;
      if(a==='shuffle')return this.save({seed:s.seed+1,verdicts:{},runId:null,vsrc:'',offsets:{}});
      if(a==='answer'){
        const i=this.index('sentence',6)+1,answers={...s.verdicts};
        if(b===2)delete answers[i];else answers[i]=b?'真':'假';
        return this.save({verdicts:answers,vsrc:s.runId?'人工校录':'手录'});
      }
      if(a==='record'&&sc.total){
        const t=all();
        t.truthpairs=t.truthpairs.filter(p=>!s.pairs.some(x=>x.pair_id===p.pair_id));
        s.pairs.forEach((p,i)=>t.truthpairs.push({...p,result:sc.full[i],seed:s.seed,
          answers:sc.list.flatMap((x,j)=>x.i===i?[{number:j+1,answer:s.verdicts[j+1]||null}]:[]),
          run_id:s.runId||null,verdict_source:s.vsrc||'接口',date:new Date().toISOString()}));
        this.message='三对题已记入贯穿记录。';return this.save();
      }
      const prompt='请只依据文献逐句判断，每行写编号和真或假。\n'+sc.list.map((x,i)=>(i+1)+'. '+x.text).join('\n');
      if(a==='prompt')return download('w10-questions.txt',prompt,'text/plain');
      if(a==='call'&&can){
        const snapshot=this.s;
        this.waiting=true;this.render();
        try{
          const r=await Model.call({card_id:'D19PAIRS',title:'学生自出真假句',materials:[{entry_id:'d19-doc'}],
            user_template:'{{material:d19-doc}}\n\n'+prompt,settings:{}},s.preset,{exerciseText:s.doc});
          if(snapshot!==this.s||s.doc!==this.s.doc||s.seed!==(this.s.seed??7)||s.pairs!==this.s.pairs||s.preset!==this.quiz().s.preset||!this.s.okSend)return;
          const verdicts={};
          if(!r.error)for(const m of (r.reply||'').matchAll(/^\s*([1-6])[.．、:：)）]?\s*(真|假)\s*[。.]?\s*$/gm))verdicts[m[1]]=m[2];
          this.save({verdicts,runId:r.run_id,vsrc:'',tab:4,offsets:{}});
        }catch(e){this.message=String(e.message).slice(0,55);}
        finally{this.waiting=false;this.render();}
      }
    }
    D19(){
      const {s,sc,approved,can}=this.quiz();
      if(!this.tab){
        const fixed=s.strat==='allTrue',k=s.k;
        return line(sel('k',{2:'每组两句',3:'每组三句'},k,'每组句数')+sel('strat',{random:'独立猜测',allTrue:'一律答真'},s.strat,'答法')+
          btn('flip:4','试 4 组')+btn('flip:100','再试 100 组')+btn('zero','清零'))+
          pair(title('全对才得分')+note('每组一真、'+(k-1)+' 假。'+(fixed?'每组总有误判。':'各句独立猜，答对机会各半。'))+
            '<strong>'+(fixed?'0%':'(½)<sup>'+k+'</sup> = '+100/2**k+'%')+'</strong>'+
            note('按句的理论得分率　'+fmt(fixed?1/k:0.5)),
            title('模拟 · 累计 '+s.flips+' 组')+scores(dots(s.pairHits,s.flips,'按组'),dots(s.sentHits,s.sents,'按句'))+
            (s.demo?note('本次前四组，逐句核对')+'<div class="pr-flips">'+s.demo.map(a=>'<b>'+a.map(v=>v?'✓':'×').join(' ')+'　'+(a.every(Boolean)?'全对':'未全对')+'</b>').join('')+'</div>':note('试四组，看同一批回答换个算法能得几分。')))+
          note('三句是课堂变式。模拟只说明计分规则，和模型的实测成绩分开。');
      }
      if(this.tab===1){
        const i=num(s.study,3),j=this.index('nocha',NOCHA.length);
        return line(choice('study',['位置','长度与干扰','真假句'],i))+
          pair(title(['把答案挪到中间','把干扰句放在旁边','用新近出版的小说'][i])+
            note(['Liu 等改变含答案段落的位置，其余位置放无关段落。','Chroma 改变文档长度，再添一句或四句近似的话。','NoCha · Karpinska 等（2024）。读者写出只差一处的一真一假两句。'][i]),
            i===2?steps('nocha',j,NOCHA.length,'观察')+title(h(NOCHA[j][0]))+note(h(NOCHA[j][1])):
            title('看哪一项变化？')+note(i?'分别看变长和干扰增多时，能否找出指定的原句。':'比较位置改变前后的答对率。Wan 等另按段落位置查摘要的忠实度。'))+
          note('见扩充甲一、案例 C-04。研究报告的数字限于所测版本和题目。');
      }
      if(this.tab===2){
        const i=num(s.question,3),p=s.pairs[i];
        return line(choice('question',SCOPES.map(x=>x[1]),i))+
          pair(field('claim_true',p.claim_true,'真句')+field('claim_false',p.claim_false,'假句'),
            title('第 '+(i+1)+' 对 · 只改一处')+field('evidence_ref',p.evidence_ref,'证据出处与页码')+
            note(sc.ready?'六句齐备。到计分页手录，或在文献页准备调用。':'请写出三对不同的句子。改题后重新判断。'));
      }
      if(this.tab===3)return pair(field('doc',s.doc,'有权使用的文献或节选',4)+note('备份将包含这些文字。请勿粘贴受限材料。'),
        title('先核材料权限')+line(sel('preset',{deepseek:'DeepSeek',kimi:'Kimi'},s.preset,'调用服务')+
          btn('call',this.waiting?'正在调用':'现场调用',false,!can))+
          '<label><input type="checkbox" data-k="okSend" '+(approved?'checked':'')+'> 我有权向所选服务发送文献和六句话</label>'+
          note('从材料说明进入模型接入。需写齐三对、贴入文献、确认权限并切到现场模式。')+
          line(btn('prompt','导出六句题目',false,!sc.ready)))+note(h(this.message||'改动文献后须重新确认，也可在计分页手录。'));
      if(!sc.ready)return title('先写齐三对不同的真假句')+line(btn('jump:2','回到出题'))+note('自拟题每对两句。三句一组只用于模拟。');
      const j=this.index('sentence',6),x=sc.list[j],ans=s.verdicts[j+1],r=all().runs.find(t=>t.run_id===s.runId);
      return steps('sentence',j,6,'句',btn('shuffle','重排并重答'))+
        pair(this.chunk('text'+j,x.text,56)+line(choice('answer',['假','真','撤回'],ans==='真'?1:ans==='假'?0:-1))+
          note('P'+(x.i+1)+' · 答案为'+(x.truth?'真':'假')+(ans?((ans==='真')===x.truth?'，判对':'，判错'):''))+
          (r?this.chunk('reply','原回答　'+(r.reply||r.error||'无'),36):''),
          title('只计判完的句或对')+scores(dots(sc.hits,sc.total,'按句'),dots(sc.correct,sc.groups,'按对'))+
          note(sc.full.map(p=>p.id+' '+(p.n<2?'未齐':p.all?'全对':'有误')).join('　'))+
          line(btn('record','记入贯穿记录',false,!sc.total)+note(h(s.vsrc||(r?mode(r):'手录')))))+
          note(h(this.message||'三对题只作练习。改变次序会清除本页判断，已存的成绩保留到下次记入。'));
    }
  }
  for(const name of ['sheet-lab','closing-lab','lcs-lab','tei-lab','truth-lab'])register(name,class extends Practice{});
})();
