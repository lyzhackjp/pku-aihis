// 候选，未经教师确认。第四周导言、文献记录与版本。
import {exercise,requirements,capital} from './records';
import {h} from '@stencil/core';
import {needs,eras,principles,laws,groups,terms} from '../../lib/opening';
import glossary from '../../assets/data/glossary.json';
const labels={'同步、导出、备份与恢复':'四种职责','原生备份与完整课程备份':'两种备份','光学字符识别':'OCR','修订与文档提交':'修订','依据变化与复核':'复核','力导向图与语义关系':'力导向图','共同出处与独立支持':'同源','反向链接':'反链','问题索引':'索引','证据矩阵':'矩阵','独立可读与原子性':'独立可读','闪念／文献／永久／项目笔记':'四类笔记','关系类型与理由':'关系理由','实体–关系模型':'实体关系','分面、聚类与记录粒度':'记录粒度','正文规范化与历史差异':'规范化','文本集及篇章单位':'篇章单位','卡片盒笔记法':'卡片盒','最小本体承诺':'最少约束','输入范围与输入快照':'输入快照','独立阅读与自主重述':'自主重述','采用／收窄／待查':'核验决定','元认知与加工检查':'元认知','权威记录与派生投影':'派生投影','FTS行号与映射':'行号映射','引文样式语言':'CSL','持久标识符':'持久标识','字段名、字段值与类型':'字段','证据 URI 与修订定位':'证据 URI','状态与就绪条件':'就绪条件','充分、必要与简约':'充分与必要','物理页与印刷页码':'两种页码','对象标识与UUID':'UUID','作品／表达／载体表现／单件':'四层实体'};
const sources=['§1.1 · 实时书库，保存只写本机','§1.1 · 实时检索，定位后仍须核读','§1.2 · 教学构造，试删字段只影响本页','§1.3 · 页序从 1 起，印页另核','§1.4 · 据 IFLA（1998）与原课件图，教学示意',
  '§1.4 · 身份与工具为示意，索引取自本机库','§1.5 · 据讲义所引 DCMI source 与当前库','§1.6 · 描述为教学节录，CSL 在本机渲染',
  '§1.6 · 当前书库内解析，PDF 序从 1 起','§2.1 · 集合与标签写入本机书库',
  '§2.2 · 实查书库，改进度为教学假设','§2.3 · 分面示例在本页计算，不写入书库','§2.4–2.6 · 草稿另存，入库页数不代表已读',
  '§3.1 · 发送前核对范围和材料权限','§3.2–3.5 · 轮次写入书库，笔记另存',
  '§4.1 · 草稿留在本机，人工版本另存入库','§4.2 · 教学卡片，PDF 序从 1 起，卡片独立保存','§5.1–5.2 · 关系由读者判断，草稿独立保存','§5.3–5.5 · 示例按出处地址对照，独立性须核读','§6.1–6.2 · 清理计划另存，保留书库原值',
  '§6.3 · 本机解析教学词表，原文用词照录','§7.1–7.2 · 工作文字另存修订，原 PDF 不变',
  '§7.3–7.5 · 只在独立空库试恢复','§8.1–8.2 · 草稿留在本机，另存 Markdown','结语 · 课后参照附录一最小记录约定、附录二八原则检查表'];
const dictionary=glossary.categories.flatMap(c=>c.terms).filter(t=>Object.hasOwn(terms,t.term));
export const initial={...exercise,index:0,aspect:0,extra:false,term:'',entry:'',opener:null as HTMLElement|null};
type Selection=typeof initial;

export function opening(id:string, title:string, s:Selection, set:(p:Partial<Selection>)=>void, el:HTMLElement){
  const n=Number(id.slice(1)), i=s.index, p=principles[i], era=eras[i], need=needs[i];
  const words=n===31?['阅读队列','来源笔记','问题索引']:groups[n];
  const pick=(index:number)=>set({index,extra:false});
  const options=(names:string[],index:number,fn:(k:number)=>void,label:string,cls='')=>
    <div role="group" aria-label={label} class={'op-choices '+cls}>{names.map((v,j)=>
      <button aria-pressed={String(j===index)} onClick={()=>fn(j)}>{v}</button>)}</div>;
  const link=(page:string,label:string)=><a href={'#'+page} onClick={e=>{
    if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&page!==id)window.dispatchEvent(new CustomEvent('opening-jump',{detail:{from:id,to:page,trigger:(e.currentTarget as HTMLElement).closest('dialog')?s.opener:e.currentTarget}}));
  }}>{label}</a>;
  const compare=(left:string,right:string,a:string,b:string)=><div class="op-pair" aria-live="polite">
    <div><small>{a}</small><p>{left}</p></div><div><small>{b}</small><p>{right}</p></div>
  </div>;
  const open=(word:string,opener=s.opener)=>{
    set({entry:word,opener});
    const dialog=el.querySelector<HTMLDialogElement>('dialog.op-dict')!;
    if(!dialog.open)dialog.showModal();
  };
  const entry=dictionary.find(t=>t.term===s.entry);
  const lookup=<div class="op-lookup">
    <div class="op-words">{words.map(word=><button aria-pressed={String(s.term===word)} onClick={()=>set({term:s.term===word?'':word})}>{labels[word]||word}</button>)}
      <button onClick={e=>open(s.term||words[0],e.currentTarget as HTMLElement)}>概念表 ↗</button></div>
    <div class="op-brief" aria-live="polite">{s.term?<span>{terms[s.term]} <button onClick={e=>open(s.term,e.currentTarget as HTMLElement)}>完整词条</button></span>:
      <span>{['讲义导言 · 今天的阅读，下一次还能用吗？','导言 · 学术阅读的处境与三重需求','导言 · 据讲义及原课件概括，右项为课堂对照','导言 · 八条原则与附录二，例子为教学构造','导言 · 演示 1　PDF 页序从 1 起算'][n]||sources[n-5]||'只在本机练习。原件、工作文字和判断分别保留。'}</span>}</div>
    <dialog class="op-dict" aria-label={n<5?'导言概念表':'文献记录概念表'} onKeyDown={e=>e.stopPropagation()} onClose={()=>set({entry:'',opener:null})}>
      <div class="op-line"><b>第四周 · {n<5?'导言':'文献记录'}概念表</b><button onClick={()=>el.querySelector<HTMLDialogElement>('dialog.op-dict').close()}>返回原处</button></div>
      <select aria-label="换读词条" onChange={(e:any)=>open(e.target.value)}>{dictionary.map(t=><option value={t.term} selected={t.term===s.entry}>{t.term}</option>)}</select>
      {entry&&<article><h2>{entry.term}</h2><p>{entry.definition}</p>
        <small>第四讲概念解释附录 · 沿用附录首讲页</small>
        <div onClick={()=>el.querySelector<HTMLDialogElement>('dialog.op-dict').close()}>{link(entry.first_slide,'前往 '+entry.first_slide+' ↗')}</div></article>}
    </dialog>
  </div>;
  const body=()=>{
    if(n===0)return <div class="op-cover">
      <div><small>北京大学历史学系　/　人工智能赋能历史研究与写作</small><h1>文献整理<br/>学术阅读<br/>个人知识系统</h1></div>
      <div><h2>今天留下的材料与理解，<br/>怎样进入下一次研究？</h2>
      {options(['找得到','辨得清','引得准'],i,pick,'选择下次研究的任务')}
      <p aria-live="polite">{['上次读到的那篇论文，靠哪个词能再找到？','两份文件同名，哪份才是我读过的版本？','那句话在原文哪一页，前后还有什么限制？'][i]}</p></div>
    </div>;
    if(n===1)return <div class="op-lesson">
      {options(needs.map(r=>r[1]+' · '+r[0]),i,pick,'三重需求')}
      <h2>{need[2]}</h2>{compare(need[3],need[4],'纸面线索','数字线索')}
      <div class="op-line"><button aria-pressed={String(s.extra)} onClick={()=>set({extra:!s.extra})}>{s.extra?'再想一想':'查看记录'}</button>
        <span aria-live="polite">{need[s.extra?5:6]}</span></div>
      <small>把材料、自己的理解和两者与问题的关系分别记下。</small></div>;
    if(n===2)return <div class="op-lesson">
      <div class="op-choices op-rail" role="group" aria-label="目录学时间轴">{eras.map((r,j)=>
        <button aria-pressed={String(i===j)} onClick={()=>pick(j)}><small>{r[0]}</small>{r[1]}</button>)}</div>
      <div class="op-line"><button aria-label="上一个" disabled={!i} onClick={()=>pick(i-1)}>←</button>
        <h2>{era[2]}</h2><button aria-label="下一个" disabled={i===7} onClick={()=>pick(i+1)}>→</button></div>
      {options(['找书','辨书','引书'],s.aspect,aspect=>set({aspect}),'观察角度')}
      {compare(era[3],era[4+s.aspect],'讲义所述','今天如何用 · '+['找书','辨书','引书'][s.aspect])}</div>;
    if(n===3)return <div class="op-lesson">
      <div class="op-line">{options(['八条原则','五定律'],s.aspect,aspect=>set({aspect}),'切换参照')}
      {!s.aspect&&link(p[3],'到 '+p[3]+' 试一试 ↗')}</div>
      {s.aspect?<div class="op-laws">{laws.map((law,j)=><div><b>{j+1}</b><span lang="en">{law[0]}</span><span>{law[1]}</span></div>)}
        <small>Ranganathan, The Five Laws of Library Science, 1931 · 据讲义，中文为教学转述</small></div>:
        <div class="op-check">
          {options(principles.map((r,j)=>(j+1)+' '+r[0]),i,pick,'检验原则','op-grid')}
          <h2>{p[1]}</h2><p>{p[2]}</p>
          {compare(p[4],p[5],'原记录','试改一处')}</div>}
    </div>;
    if(n===29){
      const questions=[
        ['我能再次找到吗？','只记下“那篇谈 AI 的文章”。','补上题名和检索词。试用 GenAI 找回那篇文章。','D27','试着找回'],
        ['我能说明依据吗？','只写“学生从中获益”。','76 份问卷回复能说明什么？把受访者的看法和学习效果分开。','D20','分清判断'],
        ['我能回到原文吗？','只留下复制的一段文字。','补上文档、页序、修订和文本块。下一次从旧地址回读。','D26','核对修订']
      ];
      const q=questions[i];
      return <div class="op-lesson">
        {options(['再次找到','说明依据','回到原文'],i,pick,'结语三问')}
        <h2>{q[0]}</h2>{compare(q[1],q[2],'上次的笔记 · 教学例','再读时要补什么')}
        <div class="op-line">{link(q[3],q[4]+' ↗')}{link('D28','记下未决问题 ↗')}</div>
      </div>;
    }
    if(n===7)return requirements(i,s,set,pick);
    if(n===9)return capital(i,s.aspect,s.extra,pick,aspect=>set({aspect,extra:false}),()=>set({extra:!s.extra}));
    return <div class="op-live"><slot/></div>;
  };
  return <section class={'opening op-'+id} aria-label={title}>
    {n!==0&&<header><small>第四讲　/　{n===31?'德教贯穿':n>=5?['1.1','演示 2','1.2','1.3','1.4','1.4','1.5','1.6','1.6','2.1','2.2','2.3','2.4–2.6','3.1','3.2–3.5','演示 5','4.2','演示 6','5.3–5.5','6.1–6.2','6.3','7.2','7.3–7.5','8.1–8.2','结语'][n-5]:n===4?'演示 1':'导言'}</small><h1>{n===31?'“德教／徳教／德敎”的用法，哪些可以比较？':n===2?<span>找书、辨书、引书：<span>两千年的基础设施</span></span>:title}</h1></header>}
    {body()}{lookup}
  </section>;
}
