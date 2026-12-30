/* 第十周 D21、D22　候选，未经教师确认。 */
(() => {
  'use strict';
  const {esc:h,store,register,parseConceptMd}=window.Deck;
  const {Mat:M,Through:T,L,reading}=window.W10;
  const {Reading,num,btn,sel,choice,line,edit,title,note,pair,parts,steps,panel}=reading;
  const links={
    'ems-a':'D10','ems-b':'D10','ems-align-table':'D10','chokugo-seibun':'D08、D20',
    'inoue-kaigo-draft':'D08、D20','inoue-letter-0620':'D14','mao-history':'D01–04、D11–13',
    'mao-conclusion':'D01–04、D11','inada-chronology-1890':'D06、D07','inada-pp3-4':'D14'
  };
  const resources=[
    ['NoCha','1,001 对真假主张，67 部小说。只公开部分题目。代码仓库未读。','novelchallenge.github.io'],
    ['FABLES','26 部小说的模型摘要，3,158 条带人工标注的主张。许可未读。','github.com/mungg/FABLES'],
    ['LLM-AggreFact','MiniCheck 汇集的 11 个有据核查数据集。','github.com/Liyan06/MiniCheck'],
    ['WikiContradict','维基百科条目内的 253 例矛盾。论文所列短网址未核。','ibm.biz/wikicontradict'],
    ['HistBench','29 种语言的 414 道历史推理题。','huggingface.co/datasets/jiahaoq/HistBench'],
    ['GHDI','德国史史料德英对照。埃姆斯电报两本见 D10，影印件只给链接。','germanhistorydocs.org'],
    ['国立公文書館','《教育勅語》原本影像。请按請求番号 平25文科00001100 查找。','www.digital.archives.go.jp']
  ];
  const link=url=>'<a href="https://'+url+'" target="_blank" rel="noopener noreferrer">'+url+' ↗</a>';
  const recordFields={tool:'工具名',date:'版本或日期',model:'背后的模型',book:'上传文件题名',edition:'版本与来源',layer:'文字层',web:'允许联网',knowledge:'允许自用知识',question:'提问全文',reply:'回答全文',verified:'引文经工具核实'};
  const options={layer:['待查','有','无','有错'],web:['待查','是','否'],knowledge:['待查','是','否'],verified:['待查','是','否']};
  const tri=x=>x==='是'?true:x==='否'?false:null;
  function toolRecord(s){
    return {tool:s.tool,version_or_date:s.date||'',model:s.model||null,
      files:s.book?[{title:s.book,edition:s.edition||'',text_layer:s.layer||'待查'}]:[],
      web_access:tri(s.web),prior_knowledge:tri(s.knowledge),question:s.question||'',reply:s.reply||'',citations_verified:tri(s.verified)};
  }
  const flow=[
    ['定义类别','在 TEI 文件头用 interpGrp 定义异文类别。可从 D18 导出校勘记。'],
    ['手工示范','运行 rdgai gui，在界面中给一部分异文归类。'],
    ['留出验证','rdgai validate 的示例参数为 --proportion 0.5 --examples 20。分开作示例和核答案的材料，再查准确率和混淆矩阵。'],
    ['分类其余异文','验证结果可以接受时，再用 rdgai classify 处理剩余异文。']
  ];
  class Tools extends Reading {
    sourceLine(){return '讲义附录 · 工具与资源　／　扩充丙、丁 · 记录只保存在本浏览器。';}
    act(k){
      if(k.startsWith('phase:'))return this.save({phase:+k.slice(6)});
      if(k==='example'){
        const pages=[
          '据扩充丙一。Python 版在课前环境安装 pip install collatex python-Levenshtein。Java 版未试。',
          'from collatex import Collation, collate\nc = Collation()\nc.add_plain_witness("A", a)\nc.add_plain_witness("B", b)',
          'a、b 分别是两本的原文。collate(c) 看表格。逐词计数用 collate(c, output="json", segmentation=False)，平行分段用 collate(c, output="tei")。'
        ];
        let i=0;return panel('CollateX · Python 用法',()=>'<p style="white-space:pre-wrap">'+h(pages[i])+'</p>'+steps('code',i,pages.length),key=>{i+=key.startsWith('next')?1:-1;});
      }
      if(k==='info')return document.querySelector('.deck-top [data-open-info]').click();
      if(k==='send'){
        const s=this.s;
        if(!s.tool?.trim()||!s.book?.trim()||!s.question?.trim()||!s.reply?.trim()){
          this.message='请补齐工具名、上传文件题名、提问和回答。';return this.render();
        }
        const row=this.sendRow({from_page:'D21',point:s.question,model_says:s.reply,
          source_ref:{citation:[s.book,s.edition].filter(Boolean).join(' · ')},tool_record:toolRecord(s)});
        Object.assign(T.pageState('D15'),{rid:row.row_id,fPage:'',fVerdict:'',tab:0});
        this.message='已送入 D15，第 '+T.get().sheet.length+' 条。可在“全文”核工具记录。';
        return this.save();
      }
      if(k==='full'){
        const pages=parts(this.s[this.s.field||'tool']||'尚未填写',120);
        let i=0;return panel('当前栏全文',()=>'<p>'+h(pages[i])+'</p>'+steps('text',i,pages.length),key=>{i+=key.startsWith('next')?1:-1;});
      }
      super.act(k);
    }
    change(k,v){this.message='';super.change(k,v);}
    D21(){
      const s=this.s;
      if(!this.tab){
        const entries=M.entries(),e=entries.find(x=>x.id===s.source)||entries[0],loaded=entries.filter(x=>x.text).length;
        return pair(title('材料条目')+'<strong>'+loaded+' / '+entries.length+' 已有正文</strong>'+
          line(sel('source',Object.fromEntries(entries.map(x=>[x.id,x.title||x.id])),e.id,'选择条目'))+
          line(btn('info','材料说明')+note('草案表 '+(M.state().drafts?.rows?.length||0)+' 份（本机包）')),
          title((e.text?'已载入':'只有题录')+' · '+(links[e.id]||'自选材料'))+
          this.chunk('entry',M.ident(e),100)+note('公开范围和送模型权限分开核对。原书扫描件不随站提供。'));
      }
      if(this.tab===1){
        const a=M.text('ems-a'),b=M.text('ems-b');
        const t=a&&b?L.align(a,b,{unit:'word',normalize:[],algorithm:'difflib'}).stats:null;
        const nums=xs=>'<div class="ref-grid four">'+xs.map((x,i)=>'<div>'+['甲','乙','相同','异文段'][i]+'<b>'+x+'</b></div>').join('')+'</div>';
        return title('埃姆斯电报 · 两本怎样切分？')+
          pair('<b>浏览器实算 · D10 默认条件</b>'+(t?nums([t.a,t.b,t.equal,t.variants]):note('缺少原文。'))+note('JavaScript 兼容 difflib。按词和标点切分，不归一。')+'<a href="#D10">D10 回看两本 ↗</a>',
            '<b>CollateX 2.3 · 课前计数</b>'+nums([235,113,45,20])+note('据扩充丙一，2026 年 11 月 16 日 Python 版。未存原输出。')+link('collatex.net'))+
          line(btn('example','用法')+note('相同单位数和异文段数分别计。中日文先自行分字或分词。'));
      }
      if(this.tab===2){
        const i=num(s.phase,4);
        return line(choice('phase',['定义','示范','验证','分类'],i))+
          pair(title('Rdgai　0'+(i+1)+' / 04')+note('据项目 README，提交 b6607ee。本课未安装运行。')+link('github.com/rbturnbull/rdgai'),
            title(flow[i][0])+'<p>'+flow[i][1]+'</p>')+note('调用商业模型要用密钥。先查材料许可和接口，能否接入 DeepSeek、Kimi 待查。');
      }
      if(this.tab===3){
        const field=s.field||'tool',v=s[field]||'',filled=Object.keys(recordFields).filter(k=>s[k]?.trim()&&s[k]!=='待查').length;
        const control=options[field]?sel(field,Object.fromEntries(options[field].map(v=>[v,v])),v,recordFields[field]):edit(field,v,recordFields[field],3);
        return pair(title('一次阅读 · '+filled+' / 11 栏')+
            line(sel('field',recordFields,field,'记录栏目')+btn('full','看全文'))+control,
            title('引文能回到哪一版？')+note(['无','有错'].includes(s.layer)?'文字层缺失或有错。先识读或换本，再核引文。':'记录工具、文件题名、提问和回答后可送入对照单。其余条件留空表示待查。')+
            line(btn('send','送入 D15')+'<a href="#D15">阅读对照单 ↗</a>')+note(h(this.message||'可对照 llm-for-zotero 的引文核查办法，本课未安装。')))+line(link('github.com/yilewang/llm-for-zotero'));
      }
      const [name,desc,url]=resources[num(s.datasetId,resources.length)];
      return line(sel('datasetId',resources.map(x=>x[0]),s.datasetId||0,'练习数据'))+pair(title(name)+link(url),title('能拿来练什么？')+'<p>'+desc+'</p>')+
        note('据扩充丁二。英文评测结果不能直接用来估计中日文史料的阅读效果。');
    }
  }
  register('tools-lab',Tools);

  const labels={text:'释文',alias:'原文与别称',where:'出现位置',problem:'解决什么问题',classroom:'课堂所见',confusion:'容易混淆',history:'历史研究'};
  const original=window.DECK_DATA.glossary;
  const button='[data-act=entry][data-entry=concepts]';
  const topButton=()=>document.querySelector('.deck-top '+button);
  class Concepts extends Reading {
    connectedCallback(){
      const saved=store.get('concepts',null);
      this.doc=L.validGlossary(saved)?saved:original;
      super.connectedCallback();
      this.addEventListener('change',async e=>{
        const f=e.target.files?.[0];if(!f)return;
        try{
          const raw=await f.text(),doc=/\.json$/i.test(f.name)?JSON.parse(raw):parseConceptMd(raw);
          if(!L.validGlossary(doc))throw Error();
          this.doc=doc;store.set('concepts',doc);
          this.reset('已载入本机表。');
        }catch{this.message='导入失败，保留当前表。请检查分组、词条和回链。';this.render();}
        this.querySelector('input[type=file]')?.focus();
      });
      // 从词条暂访首见页。只接管这一趟返回，不改变其他页的查词和地图。
      const back=event=>{
        if(document.querySelector('dialog[open],.model-shade,.overview'))return;
        if(location.hash==='#D22'&&this.origin){
          if(event.type==='click'?!event.target.closest(button):event.key!=='Escape'||event.isComposing)return;
          event.preventDefault();event.stopPropagation();
          const deck=this.closest('deck-container');
          deck.go(this.origin);
          this.origin=null;delete deck.returnTo.concepts;
          topButton().focus();return;
        }
        if(!this.visit)return;
        if(location.hash!=='#'+this.visit){this.visit=null;return;}
        if(event.type==='click'?!event.target.closest(button):event.key!=='Escape'||event.isComposing)return;
        event.preventDefault();event.stopPropagation();
        this.visit=null;this.closest('deck-container').go('D22');
        this.querySelector('[data-k=visit]')?.focus();
      };
      window.addEventListener('click',back,true);
      window.addEventListener('keydown',back,true);
    }
    onShow(){
      const deck=this.closest('deck-container');
      const from=deck.returnTo.concepts||history.state?.w10IndexOrigin;
      this.origin=['D20','D21'].includes(from)?from:null;
      if(this.origin){
        deck.returnTo.concepts=this.origin;
        history.replaceState({...history.state,w10IndexOrigin:this.origin},'');
      }
      super.onShow();
    }
    sourceLine(){return (this.doc===original?'课程原表':'本机导入表')+' · 共 '+this.doc.categories.reduce((n,c)=>n+c.terms.length,0)+' 个词条。前周指引另列。';}
    reset(msg){
      this.message=msg;
      this.save({group:'',query:'',term:'0',column:'text',offsets:{},previous:'0'});
    }
    change(k,v){
      const patch={[k]:v,offsets:{}};
      if(['query','group'].includes(k))patch.term='0';
      this.save(patch);
    }
    act(k){
      if(k==='clear')return this.save({group:'',query:'',term:'0',offsets:{}});
      if(k==='reset'){store.del('concepts');this.doc=original;return this.reset('已恢复课程原表。');}
      if(k==='visit'&&this.first){
        this.visit=this.first;
        this.closest('deck-container').go(this.first);
        const b=topButton();b.textContent='返回概念表';b.focus();return;
      }
      super.act(k);
    }
    D22(){
      const s=this.s,d=this.doc;
      if(this.tab===1){
        const prev=d.previous||[];
        if(!prev.length)return note('本表未附前周指引。');
        const i=num(s.previous,prev.length);
        return line(sel('previous',prev.map((v,j)=>(j+1)+' · '+v.split('：')[0]),i,'前周指引'))+
          title('前几周已讲　'+(i+1)+' / '+prev.length)+this.chunk('prev',prev[i],110);
      }
      if(this.tab===2)return pair(title('课程原表与本机表')+
        '<label>导入 Markdown 或 JSON <input aria-label="导入概念表" type="file" accept=".md,.txt,.json"></label>'+
        line(btn('reset','恢复课程原表'))+note(h(this.message||'只替换本页查阅表。演示页的简释仍按课程原表。')),
        title('怎样读这张表')+this.chunk('intro',d.intro||'先选组，再查词。',118));
      const q=(s.query||'').trim().toLowerCase(),cats=d.categories;
      const group=cats[s.group]?s.group:'';
      const hits=cats.flatMap((c,i)=>String(i)===group||group===''?c.terms.filter(t=>
        [t.term,t.en,...Object.values(t.fields),...t.paragraphs].join(' ').toLowerCase().includes(q)):[]);
      const i=num(s.term,hits.length),t=hits[i];
      const filters=line('<input type="search" data-k="query" value="'+h(s.query)+'" placeholder="查术语、英文或释义" aria-label="搜索概念">'+
        sel('group',{'':'全部分组',...Object.fromEntries(cats.map((c,j)=>[j,c.label]))},group,'分组')+btn('clear','清除'));
      this.first=t?.first_slide;
      if(!t)return filters+title('本组没有匹配的概念')+note('改用短词或清除筛选。');
      const col=s.column||'text',body=col==='text'?t.paragraphs.join('　'):t.fields[col];
      return filters+pair(line(sel('term',hits.map((x,j)=>(j+1)+' · '+x.term),i,'匹配词条')+note('匹配 '+hits.length+' 条'))+
        this.chunk('name',[t.term,t.en].filter(Boolean).join(' · '),48,v=>title(h(v)))+
        line(this.first?btn('visit','首见 '+this.first):note('首见页待定'))+
        (t.formula?note('公式为纯文本近似，请对照原表。'):''),
        line(sel('column',labels,col,'词条栏目'))+this.chunk('meaning',body||'本栏未录。',114));
    }
  }
  register('concept-table',Concepts);
})();
