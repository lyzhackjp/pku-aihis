/* 第十二周 D25 与抽取流程 · 候选，未经教师确认 */
/* 公开构建只含教学构造的样例；第七周、第九周的材料由教师在课堂现场"导入本机材料包"（存于本浏览器，不进公开站点）。 */
(() => {
  'use strict';
  const { register, store, esc:h, download } = window.Deck;
  const { frame } = window.W12;

  /* ---------- 教学构造样例（虚构，便于不导入材料包时也能操作） ---------- */
  const DEMO = {
    format: 'w12-d25-pack/v1', title: '教学构造样例（虚构）', note: '人物、年份与机制卡都是为讲解编的，不出自任何史料。',
    mech_cards: [{ id: 'demo-school', title: '某省新式学堂开办先后（教学构造）', source: '本页虚构',
      fields: {
        pattern: { text: '各县新式学堂的开办，先在通商口岸附近的县出现，再向内地扩散', origin: ['史料'] },
        actors: { text: '县（属性：离口岸的距离、士绅人数、有无书院可改）', origin: ['史料'] },
        environment: { text: '省里的学务章程；经费只能从本县筹措', origin: ['史料'] },
        rules: { text: '如果邻县已办学、且本县士绅人数超过某个门槛，就在下一年开办', origin: ['理论'] },
        schedule: { text: '一步一年；各县同时决定', origin: ['理论'] },
        observation: { text: '记录各县开办年份，与方志所载开办年份对照；零模型：各县开办年份随机', origin: ['已知结局'] },
      } }],
    extraction: {
      title: '人物记录抽取（教学构造）', note: '五条虚构的原文片段；"模型输出"是为展示三种路径而编的，不是实际运行结果。',
      fields: [{ name: 'name', label: '姓名', type: 'str', required: true }, { name: 'year', label: '生年（公历）', type: 'int', min: 1868, max: 1912 }, { name: 'page', label: '页码', type: 'int', min: 1, max: 9999 }],
      records: [
        { id: 'r1', excerpt: '甲某，明治二十年生于某县。', page: 12, attempts: [{ name: '甲某', year: 1887, page: 12 }], gold: { name: '甲某', year: 1887, page: 12 } },
        { id: 'r2', excerpt: '乙某，明治四十五年七月生。', page: 15, attempts: [{ name: '乙某', year: 1945, page: 15 }, { name: '乙某', year: 1912, page: 15 }], gold: { name: '乙某', year: 1912, page: 15 } },
        { id: 'r3', excerpt: '丙某，明治三年生。', page: 21, attempts: [{ name: '丙某', year: '明治三年', page: 21 }, { name: '丙某', year: 1870, page: 21 }], gold: { name: '丙某', year: 1870, page: 21 } },
        { id: 'r4', excerpt: '丁某，大正二年生。', page: 30, attempts: [{ name: '丁某', year: 1913, page: 30 }, { name: '丁某', year: 1913, page: 30 }, { name: '丁某', year: 1913, page: 30 }], gold: { name: '丁某', year: 1913, page: 30 } },
        { id: 'r5', excerpt: '戊某，明治十四年生。', page: 33, attempts: [{ name: '戊某', year: 1880, page: 33 }], gold: { name: '戊某', year: 1881, page: 33 } },
      ] },
  };


  const {First,button:b,line,pick,tabs,sheet}=frame;
  const MF=[['pattern','要解释的格局'],['actors','行动者'],['environment','环境与制度'],['rules','规则'],['schedule','时间推进'],['observation','观测与检验']];
  const places=['还没放','数据结构与更新','参数与出处','端到端测试','属性测试','事后对照'];
  const files=['','model.py','config.toml','tests/test_e2e.py','tests/test_props.py','notes/对照.md'];
  const fits=[[3],[1],[2],[1,4],[1],[3]];
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const str=x=>typeof x==='string'&&!!x.trim();
  const absent=x=>x==null||typeof x==='string'&&!x.trim();
  const need=(ok,msg)=>{if(!ok)throw Error(msg);};
  const unique=list=>list.every(str)&&new Set(list).size===list.length;
  function normalize(j){
    const ninth=j?.format==='w09-through/v1';
    need(ninth||j?.format==='w12-d25-pack/v1','请选第九周贯穿记录或本页材料包。');
    const pack={format:'w12-d25-pack/v1'};
    if(ninth||j.mech_cards!==undefined){
      need(Array.isArray(j.mech_cards)&&j.mech_cards.length,'没有机制卡。');
      pack.mech_cards=j.mech_cards.map((c,i)=>{
        need(obj(c?.fields),'缺少机制卡栏目。');
        const fields={};
        for(const [key] of MF){
          const f=c.fields[key];
          if(f==null)continue;
          need(obj(f)&&typeof f.text==='string'&&Array.isArray(f.origin??[])&&(f.origin??[]).every(str),'请检查栏目文字和来源。');
          fields[key]={text:f.text,origin:f.origin??[]};
        }
        need(Object.values(fields).some(f=>str(f.text)),'机制卡没有内容。');
        return {id:c.id||'card-'+i,title:str(c.title)?c.title:'机制卡 '+(i+1),fields};
      });
      need(unique(pack.mech_cards.map(c=>c.id)),'请检查重复或无效的卡号。');
    }
    if(!ninth&&j.extraction!==undefined){
      const e=j.extraction;
      need(Array.isArray(e?.fields)&&e.fields.length&&Array.isArray(e.records)&&e.records.length,'缺少字段或抽取记录。');
      need(unique(e.fields.map(f=>f?.name))&&unique(e.records.map(r=>r?.id)),'字段名、记录号不能为空或重复。');
      need(e.retry===undefined||typeof e.retry==='boolean','请检查重试标记。');
      need(e.attempt_labels===undefined||Array.isArray(e.attempt_labels)&&e.attempt_labels.every(str),'请检查输出名称。');
      for(const f of e.fields){
        need((f.required===undefined||typeof f.required==='boolean')&&['str','int'].includes(f.type)&&str(f.label)&&!Object.hasOwn(Object.prototype,f.name),'请检查字段类型、名称和题签。');
        need([f.min,f.max].every(x=>x==null||Number.isSafeInteger(x))&&!(f.min!=null&&f.max!=null&&f.min>f.max),'请检查整数上下限。');
        if(f.pattern){
          need(str(f.pattern),'请检查格式规则。');
          try{ new RegExp(f.pattern); }catch{throw Error('格式规则无效。');}
        }
      }
      for(const r of e.records){
        need(str(r.excerpt)&&Array.isArray(r.attempts)&&r.attempts.length&&r.attempts.every(obj),'每条记录须有原句和至少一份输出。');
        need(r.gold==null||obj(r.gold),'请检查参照字段。');
      }
      pack.extraction=e;
    }
    need(pack.mech_cards||pack.extraction,'未找到可用栏目。');
    return pack;
  }
  function check(v,f){
    if(absent(v))return f.required?'缺少必填项':'';
    if(f.type==='int'){
      if(!Number.isSafeInteger(v))return '应为整数';
      if(f.min!=null&&v<f.min)return '小于下限 '+f.min;
      if(f.max!=null&&v>f.max)return '大于上限 '+f.max;
    }
    if(f.type==='str'&&typeof v!=='string')return '应为文字';
    if(f.pattern&&typeof v==='string'&&!new RegExp(f.pattern).test(v))return '不合格式';
    return '';
  }
  // 课堂参照只适用于原有的双份抽取练习。保留材料中的原值和注释。
  function courseSet(e){
    const ids=Array.from({length:17},(_,i)=>'o'+String(i+1).padStart(2,'0')).concat('b01','d01');
    return e.retry===false&&e.records.every(r=>r.attempts.length===2)&&e.records.length===19&&e.fields.map(f=>f.name).join()==='holder,year'&&
      e.attempt_labels?.join()==='约束解码,不加约束'&&ids.every(id=>e.records.some(r=>r.id===id))&&
      e.records.find(r=>r.id==='o11').gold?.year===1067&&e.records.find(r=>r.id==='b01').gold?.year===1019;
  }
  function reference(r,name,course){
    const v=r.gold?.[name];
    if(course&&name==='year'){
      if(r.id==='o11')return {kind:'缺参照',reason:'即位年可推为 1067，迁官未明言同年。留空，不计相合。'};
      if(r.id==='b01')return {kind:'推定',value:1019,reason:'据卒年和虚岁推算，1085 − 67 ＋ 1 ＝ 1019。'};
      if(!absent(v))return {kind:'明记或承上纪年',value:v};
    }
    return absent(v)?{kind:'缺参照'}:{kind:'参照',value:v};
  }
  function compute(e,rules={},reverse=false){
    const fs=e.fields.map((f,i)=>({...f,...rules[i]})),course=courseSet(e);
    const rows=e.records.map(r=>{
      const path=r.attempts.map((x,i)=>({x,i,errors:fs.map(f=>check(x[f.name],f))}));
      if(reverse&&e.retry===false)path.reverse();
      const at=path.findIndex(p=>!p.errors.some(Boolean));
      const values=fs.map(f=>{
        const ref=reference(r,f.name,course),value=path[at]?.x[f.name];
        return {...ref,written:value,hit:at>=0&&!absent(ref.value)&&value===ref.value};
      });
      return {r,path,at,values};
    });
    const good=rows.filter(x=>x.at>=0).length;
    return {course,fs,rows,good,later:rows.filter(x=>x.at>0).length};
  }
  const row=(...x)=>`<div class="f-row">${x.join('')}</div>`;
  const card=(title,body)=>`<article><small>${h(title)}</small>${body}</article>`;
  const pair=(...x)=>`<div class="f-life ex-pair">${x.join('')}</div>`;
  const para=x=>`<p>${h(x)}</p>`;
  const warn=x=>`<p role="status" class="f-warn">${h(x)}</p>`;
  const short=(x,n=28)=>Array.from(String(x)).length>n?Array.from(String(x)).slice(0,n).join('')+'…':String(x);
  const show=x=>absent(x)?'空':typeof x==='string'?x:JSON.stringify(x);
  function read(owner,title,text){
    const lines=[];
    let block='';
    for(const part of String(text||'空').match(/[^\n]{1,100}\n?|\n/gu)){
      if(block&&(Array.from(block+part).length>105||(block+part).split('\n').length>10)){lines.push(block);block='';}
      block+=part;
    }
    if(block)lines.push(block);
    let at=0;
    sheet(owner,title,k=>{
      if(k==='forward')at++;
      if(k==='backward')at--;
      return `<div class="ex-text">${h(lines[at])}</div>`+row(b('backward',0,'上一段',null,at?'':'disabled'),
        line((at+1)+' / '+lines.length),b('forward',0,'下一段',null,at+1<lines.length?'':'disabled'));
    });
  }
  function route(c,i,d){
    const f=c.fields[MF[i][0]],known=f?.origin.includes('已知结局');
    if(!str(f?.text))return '这一栏还没有内容。';
    if(!d)return '选一个去处，或把这一栏拖到按钮上。';
    if(known)return d===5?'已知结局只留作事后对照。':'已知结局不能写成测试或模型条件。请移到事后对照。';
    return fits[i].includes(d)?'与乙五的示范相符。':'乙五建议放入“'+places[fits[i][0]]+'”。';
  }
  function skeleton(c,map,property){
    return files.slice(1).map((file,n)=>{
      const lines=MF.flatMap(([k,label],i)=>map[i]===n+1?[label+' · '+(c.fields[k].origin.join('、')||'来源未标')+'\n'+c.fields[k].text]:[]);
      if(n===3&&property)lines.push('自拟性质 · '+property);
      return file+'\n'+(lines.join('\n')||'尚未放入');
    }).join('\n\n');
  }
  const fresh=()=>({card:0,field:0,maps:{},props:{},record:0,attempt:0,col:0,rules:{},reverse:false});
  const KEY='d25-pack';
  const loaded=()=>{try{const x=store.get(KEY,null);return x?normalize(x):{};}catch{return {};}};
  class D25 extends First{
    labels=['机制卡','校验','相合率','材料'];
    start(){
      this.pack=loaded();
      const old=store.get('page:D25',{})||{};
      return {...fresh(),tab:old.tab==='extract'?1:0};
    }
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('dragstart',e=>{
        if(e.target.closest('[data-move]'))e.dataTransfer.setData('text/plain','column-'+this.s.field);
      });
      this.addEventListener('dragover',e=>{if(e.target.closest('[data-do="dest"]'))e.preventDefault();});
      this.addEventListener('drop',e=>{
        const t=e.target.closest('[data-do="dest"]');
        if(!t)return;
        e.preventDefault();
        if(!t.disabled&&e.dataTransfer.getData('text/plain')==='column-'+this.s.field)this.act('dest',t.dataset.v);
      });
    }
    get cards(){return this.pack.mech_cards||DEMO.mech_cards;}
    get ex(){return this.pack.extraction||DEMO.extraction;}
    get example(){return !this.pack.extraction||this.ex.title===DEMO.extraction.title;}
    get sampleCard(){return !this.pack.mech_cards||this.cards[this.s.card].id===DEMO.mech_cards[0].id&&this.cards[this.s.card].title===DEMO.mech_cards[0].title;}
    get result(){return compute(this.ex,this.s.rules,this.s.reverse);}
    heading(){return ['已知结局放在哪里？','哪一份可以写入？','通过校验就对了吗？','换用自己的材料'][this.s.tab];}
    from(){return ['乙五 · 第九周 4.3','乙六 · 本讲 2.2','乙六 · 逐字段核对','本机导入'][this.s.tab];}
    words(){return this.s.tab===0?['属性测试','端到端测试']:['单元测试','端到端测试','JSON'];}
    render(){
      if(!this.cards[this.s.card]||!this.ex.records[this.s.record]||!this.ex.fields[this.s.col])Object.assign(this.s,fresh());
      super.render();
      this.classList.add('ex-lab');
    }
    mechanism(){
      const {card:i,field:q,maps,props}=this.s,c=this.cards[i],m=maps[i]||{},f=c.fields[MF[q][0]];
      const bad=MF.some(([k],j)=>m[j]&&m[j]!==5&&c.fields[k]?.origin.includes('已知结局'));
      return row(pick('card','选卡',this.cards.map((x,j)=>(j+1)+' '+short(x.title,18)),i),
        line((this.sampleCard?'虚构示例':'导入卡')+' · 已放 '+Object.values(m).filter(Boolean).length+' / 6'))+
        row(pick('field','栏目',MF.map(([k,l],j)=>l+(m[j]?' ✓':'')),q),b('more',0,'查原卡'),b('outline',0,'程序骨架'))+
        pair(card(MF[q][1]+' · '+short(f?.origin.join('、')||'来源未标',18),
          `<p draggable="true" data-move>${h(short(f?.text||'空',60))}</p>`),
          card('对应位置',`<div class="ex-places">${places.map((d,j)=>b('dest',j,d,(m[q]||0)===j,!str(f?.text)?'disabled':'')).join('')}</div>`))+
        (bad?warn('有已知结局写入模型或测试。请改放“事后对照”。'):para(route(c,q,m[q])))+
        row(`<label>自拟性质 <input data-field="property" value="${h(props[i]||'')}" maxlength="120" placeholder="例如：已开办的县数只增不减"></label>`);
    }

    records(stats){
      const s=this.s,e=this.ex,{rows,fs,good,later}=this.result,entry=rows[s.record],{r,path,at,values}=entry;
      const col=s.col,f=fs[col],ref=values[col],unit=e.retry===false?'份':'次';
      const selected=path[s.attempt]||path[0],current=path.indexOf(selected);
      const top=row(pick('record','记录',rows.map(({r,at},i)=>short(r.id,10)+' · '+(at<0?'失败':at?'随后通过':'起初通过')),s.record),
        pick('col','字段',fs.map(f=>short(f.label,12)),col),b('raw',0,'原句与注'))+
        line((this.example?'虚构':'导入')+' · '+(e.retry===false?'独立输出':'模拟重试')+
          '　通过 '+good+' / '+rows.length+'（后续 '+later+'）失败 '+(rows.length-good));
      if(stats){
        const vs=rows.map(x=>x.values[col]),hits=vs.filter(x=>x.hit).length;
        const kinds=[...new Set(vs.map(x=>x.kind))];
        return top+pair(card(short(f.label,16)+' · 写入且相合 / 全部记录',
          `<strong>${hits} / ${rows.length}　${+(100*hits/rows.length).toFixed(1)}%</strong><div class="ex-meter" style="--n:${hits/rows.length*100}%"></div>`+
          line('例：10 条中 9 条相合，得 90%。')),
          card('参照构成',kinds.map(k=>{
            const a=vs.filter(x=>x.kind===k);
            return para(k+' '+a.length+' 条'+(k==='缺参照'?'，不计相合':'，相合 '+a.filter(x=>x.hit).length+' 条'));
          }).join('')))+
          para('本条写入 '+(at<0?'失败':short(show(ref.written),15))+'　·　'+ref.kind+' '+short(show(ref.value),15))+
          line(ref.reason||'未写入、无参照或值不同都不计相合。年份相合不能代替归属核查。');
      }
      const rule=f.type==='int'?row(...['min','max'].map((k,i)=>
        `<label>${i?'上限':'下限'} <input type="number" data-field="${k}" value="${h(f[k]??'')}" step="1"></label>`),b('reset',0,'还原范围')):
        line((f.required?'必填文字':'可空文字')+(f.pattern?' · 须合格式':''));
      const status=current===at?'采用第 '+(current+1)+' '+unit+'输出':at>=0&&current>at?'未轮到，供对读':current+1<path.length?(e.retry===false?'改看下一份':'带错重试'):'失败，不写入';
      const issues=selected.errors.flatMap((x,j)=>x?[short(fs[j].label,9)+' '+x]:[]);
      const result=at<0?'未写入':ref.kind==='缺参照'?'无参照':ref.hit?'相合':'不相合';
      return top+rule+warn(this.error||'')+
        row(pick('attempt','看输出',path.map((p,j)=>(j+1)+' · '+short(e.attempt_labels?.[p.i]||(e.retry===false?'原序 '+(p.i+1):j?'第 '+j+' 次重试':'初次输出'),12)),current),
          b('all',0,'逐项核对'),e.retry===false?b('reverse',0,s.reverse?'还原顺序':'调换顺序',s.reverse):'')+
        pair(card(short(r.excerpt,34),para('本'+unit+'　'+short(show(selected.x[f.name]),16))+
          (issues.length?warn(issues[0]+(issues.length>1?' 等 '+issues.length+' 项':'')):line('通过格式与范围校验'))),
        card(status,para('写入　'+(at<0?'—':short(show(ref.written),15)))+
          para(ref.kind==='缺参照'?'无参照 · 不计相合':ref.kind+'　'+short(show(ref.value),12)+' · '+result)))+
        line(ref.reason||(e.retry===false?'按当前次序取第一份合格的输出。各份独立生成。':'以预存值模拟重试。合格就停止，仍须回原句核对。'));
    }
    materials(){
      return pair(card('乙五 · 机制卡',para(this.pack.mech_cards?this.cards.length+' 张本机卡':'一张虚构卡')+
        line('可从第九周贯穿记录 w09-through/v1 取出机制卡。空卡不能导入。')),
        card('乙六 · 抽取',para(this.pack.extraction?this.ex.records.length+' 条本机记录':'五条虚构记录')+
        line('用模板 w12-d25-pack/v1。独立输出请设 retry 为 false。')))+
        row(b('choose',0,'导入本机材料包'),`<input hidden type="file" accept=".json,application/json" data-field="file">`,
          b('tpl',0,'下载模板'),b('clear',0,'移除材料',null,Object.keys(this.pack).length?'':'disabled'))+
        para('只替换包内所含的练习。换卡清除原分配，换抽取重置范围。记录保存在本浏览器。')+
        line('模板是虚构练习。请在共用电脑上用完后移除材料。')+
        `<p role="status" class="f-warn">${h(this.message||'')}</p>`;
    }
    view(){return this.s.tab===0?this.mechanism():this.s.tab===3?this.materials():this.records(this.s.tab===2);}
    edit(t){if(t.dataset.field==='property')this.set({props:{...this.s.props,[this.s.card]:t.value}},false);}
    replace(p){
      const next=p?{...this.pack,...p}:{},reset={};
      if(!p||p.mech_cards)Object.assign(reset,{card:0,field:0,maps:{},props:{}});
      if(!p||p.extraction)Object.assign(reset,{record:0,col:0,attempt:0,rules:{},reverse:false});
      if(p)store.set(KEY,next);else store.del(KEY);
      if(JSON.stringify(store.get(KEY,null))!==JSON.stringify(p?next:null))throw Error('浏览器存储不可用或容量不足。');
      this.pack=next;
      this.message=p?'已载入'+[p.mech_cards?'机制卡':'',p.extraction?'抽取记录':''].filter(Boolean).join('和')+'。':'已恢复虚构示例。';
      this.error='';
      this.set(reset);
    }
    async load(f){
      const ticket=this.ticket=Symbol();
      try{
        need(f.size<=2000000,'文件超过 2 MB。');
        const text=await f.text();
        if(this.ticket!==ticket)return;
        try{this.replace(normalize(JSON.parse(text)));}catch(e){throw e instanceof SyntaxError?Error('无法解析 JSON。'):e;}
      }catch(e){
        if(this.ticket===ticket){this.message='未载入，原内容保留。'+short(e.message,32);this.render();}
      }
    }
    act(k,v,t){
      const s=this.s,i=s.card,c=this.cards[i],m=s.maps[i]||{};
      if(k==='choose')return this.querySelector('[type=file]').click();
      if(k==='file'){const f=t.files[0];t.value='';if(f)return this.load(f);return;}
      if(k==='clear'){
        this.ticket=null;
        try{this.replace(null);}catch(e){this.message=e.message;this.render();}
        return;
      }
      if(k==='tpl')return download('w12-d25-pack.模板.json',JSON.stringify(DEMO,null,2),'application/json');
      if(k==='property')return;
      if(k==='more')return read(this,'机制卡 · 第九周 4.3',c.title+'\n'+MF.map(([key,label])=>{
        const x=c.fields[key];return label+' · '+(x?.origin.join('、')||'未标')+'\n'+(x?.text||'空');
      }).join('\n'));
      if(k==='outline')return read(this,'程序骨架 · 注释示意',skeleton(c,m,s.props[i]));
      if(k==='dest')return this.set({maps:{...s.maps,[i]:{...m,[s.field]:+v}}});
      if(k==='card'||k==='field')return this.set({[k]:+v});
      this.error='';
      if(k==='reverse')return this.set({reverse:!s.reverse,attempt:0});
      if(k==='record'||k==='col')return this.set({[k]:+v,attempt:0});
      if(k==='attempt')return this.set({attempt:+v});
      const {rows,fs}=this.result,{r,path,values,at}=rows[s.record],f=fs[s.col];
      if(k==='raw')return read(this,'原句与参照',[r.id,r.excerpt,r.page!=null?'材料标页 '+r.page:'',
        values[s.col].reason,'原包参照 '+JSON.stringify(r.gold??{}),r.note?'原包注 · '+r.note:'',this.ex.title,this.ex.note,this.ex.source].filter(Boolean).join('\n'));
      if(k==='all')return read(this,'各份输出 · 按本次顺序',path.map(({i,x,errors},j)=>
        [this.ex.attempt_labels?.[i]||'原序 '+(i+1),j===at?'写入':at>=0&&j>at?'未采用，供对读':'未通过',
          JSON.stringify(x),...fs.map((fd,a)=>fd.label+' · '+(errors[a]||'通过'))].join('\n')).join('\n\n'));
      if(k==='reset')return this.set({rules:{...s.rules,[s.col]:{}}});
      if(['min','max'].includes(k)){
        const fd={...f,[k]:v===''?null:Number(v)};
        if(t.validity.badInput||fd[k]!=null&&!Number.isSafeInteger(fd[k])||fd.min!=null&&fd.max!=null&&fd.min>fd.max){
          this.error='请输入整数，下限不能高于上限。保留原范围。';
          this.render();return;
        }
        this.set({rules:{...s.rules,[s.col]:{min:fd.min,max:fd.max}}});
      }
    }
  }
  register('w12-d25',D25);
})();
