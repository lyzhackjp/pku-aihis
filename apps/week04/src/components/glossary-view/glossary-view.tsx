// 候选，未经教师确认。第四周概念讲解附录。
import {Component,h,State,Listen,Element} from '@stencil/core';
import {parseConceptAppendix,validateConcepts,conceptMarkdown,ConceptCategory} from '../../lib/concept-appendix';
import {searchTerms,readingPanels} from '../../lib/appendix';
import {downloadBytes} from '../shared/download';
import original from '../../assets/data/glossary.json';

const storageKey='week04-concept-appendix/v1';
@Component({tag:'glossary-view',shadow:false})
export class GlossaryView{
  @Element() el:HTMLElement;
  private defaults=validateConcepts(original).categories;
  @State() categories:ConceptCategory[]=this.defaults;
  @State() query='';
  @State() category=-1;
  @State() index=0;
  @State() part=0;
  @State() manage=false;
  @State() regex=false;
  @State() message='';
  @State() text='';
  @State() imported=false;
  componentWillLoad(){
    try{
      const saved=localStorage.getItem(storageKey);
      if(saved){this.categories=validateConcepts(JSON.parse(saved)).categories;this.imported=true;}
    }catch{this.message='本地稿不可读，暂用课程附录。';}
  }
  private select(i=0){this.index=i;this.part=0;}
  private reset(){this.select();this.category=-1;this.query='';this.regex=false;}
  private load(text:string,json=false){
    try{
      if(new TextEncoder().encode(text).length>1000000)throw Error('原稿超过 1 MB');
      const next=json?validateConcepts(JSON.parse(text)):parseConceptAppendix(text);
      localStorage.setItem(storageKey,JSON.stringify(next));
      this.categories=next.categories;this.imported=true;
      this.reset();this.message='已保存到本机，可返回查词。';this.text='';
    }catch(e){this.message='导入失败，原稿保留。'+(e instanceof SyntaxError?'JSON 格式错误。':String(e.message).slice(0,36));}
  }
  private async file(file:File){
    try{
      if(file.size>1000000){this.message='超过 1 MB，保留原稿。';return;}
      this.load(await file.text(),/\.json$/i.test(file.name));
    }catch{this.message='文件读取失败，保留原稿。';}
  }
  @Listen('appendix-lookup',{target:'window'}) lookup(){
    this.manage=false;
    requestAnimationFrame(()=>this.el.querySelector<HTMLInputElement>('[aria-label="搜索术语"]')?.focus({preventScroll:true}));
  }
  private return(){window.dispatchEvent(new CustomEvent('appendix-back'));}
  render(){
    const {matches,error}=searchTerms(this.categories,this.category,this.query,this.regex);
    const t=matches[this.index],total=this.categories.reduce((a,c)=>a+c.terms.length,0);
    const chunks=t?readingPanels(t.definition):[];
    const first=t?.first_slide;
    const reset=<button onClick={()=>this.reset()}>清空筛选</button>;
    return <section class="opening op-D30" aria-label="概念讲解附录">
      <header><h1>概念讲解附录</h1>
        <button aria-pressed={String(this.manage)} onClick={()=>this.manage=!this.manage}>{this.manage?'返回查词':'本机原稿'}</button>
        <button onClick={()=>this.return()}>返回原页</button></header>
      {this.manage?<div class="ax-editor">
        <h2>更新本机的概念表</h2>
        <small>先下载留底。导入整份 Markdown 或 JSON（限 1 MB），通过检查后替换本机附录。各页简释沿用课程稿。</small>
        <div class="ax-row"><button onClick={()=>downloadBytes(new TextEncoder().encode(conceptMarkdown(this.categories)),'第四周概念讲解附录.md')}>下载可编辑原稿</button>
          <button disabled={!this.imported} onClick={()=>{
            if(!confirm('移除本机导入稿，恢复课程附录？'))return;
            try{localStorage.removeItem(storageKey);this.imported=false;this.categories=this.defaults;this.reset();this.message='已恢复课程附录。';}
            catch{this.message='未能写入，原稿保留。';}
          }}>恢复课程附录</button></div>
        <input type="file" aria-label="导入概念附录" accept=".md,.txt,.json" onChange={(e:any)=>{const f=e.target.files?.[0];e.target.value='';if(f)void this.file(f);}}/>
        <textarea aria-label="粘贴整份原稿" placeholder="也可在这里粘贴整份 Markdown 或 JSON 原稿。" value={this.text} onInput={(e:any)=>this.text=e.target.value}/>
        <button onClick={()=>this.load(this.text,/^\s*[{[]/.test(this.text))}>导入粘贴稿</button>
        <small role="status">{this.message||'无效原稿不会替换现有词条。'}</small>
      </div>:<div class="ax-lookup">
        <div class="ax-search">
          <select aria-label="选择概念分类" onChange={(e:any)=>{this.category=+e.target.value;this.select();}}>
            <option value="-1" selected={this.category===-1}>全部分类 · {total} 条</option>
            {this.categories.map((c,i)=><option value={i} selected={this.category===i}>{c.label} · {c.terms.length}</option>)}
          </select>
          <input aria-label="搜索术语" placeholder="搜词名、外文或释义" value={this.query} onInput={(e:any)=>{this.query=e.target.value;this.select();}}/>
          <div class="ax-row"><label><input type="checkbox" checked={this.regex} onChange={(e:any)=>{this.regex=e.target.checked;this.select();}}/>正则查找</label>{reset}</div>
          {t&&<select aria-label="查阅匹配词条" onChange={(e:any)=>this.select(+e.target.value)}>{matches.map((m,i)=>
            <option value={i} selected={this.index===i}>{i+1} · {m.term}</option>)}</select>}
          <div class="ax-row">
            <button disabled={!this.index} onClick={()=>this.select(this.index-1)}>上一条</button>
            <b aria-live="polite">{t?this.index+1:0} / {matches.length}</b>
            <button disabled={this.index+1>=matches.length} onClick={()=>this.select(this.index+1)}>下一条</button>
          </div>
        </div>
        <article aria-live="polite">{t?<div class="ax-definition">
          <small>{t.label}</small><h2>{t.term}</h2>{t.en&&<small>{t.en}</small>}
          <p>{chunks[this.part]}</p>
          {chunks.length>1&&<div class="ax-row"><button disabled={!this.part} onClick={()=>this.part--}>上段</button>
            <small>释义 {this.part+1} / {chunks.length}</small><button disabled={this.part+1===chunks.length} onClick={()=>this.part++}>下段</button></div>}
          <div class="ax-row">{first&&first!=='D30'?<button class="op-source" onClick={e=>window.dispatchEvent(new CustomEvent('appendix-link',{detail:{to:first,trigger:e.currentTarget}}))}>回查 {first} ↗</button>:
            <small>{first==='D30'?'本附录收录':'原稿未标首讲页'}</small>}
            {t.wiki?.url&&<a href={t.wiki.url} target="_blank" rel="noopener noreferrer">延伸阅读 ↗</a>}</div>
        </div>:<div role="status"><h2>{error?'请检查检索式':'没有匹配词条'}</h2><p>{error||'试试缩短检索词，或清空分类和检索条件。'}</p></div>}</article>
      </div>}
      <small class="ax-foot">{this.imported?'本机导入稿':'课程附录'} · {total} 条　{!this.manage&&this.message.startsWith('本地稿不可读')?this.message:'页号据附录标注。术语在史料中的意思须回原文核对。'}</small>
    </section>;
  }
}
