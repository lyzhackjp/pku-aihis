// 候选，未经教师确认。七步共用主课件的书库、阅读轮次、笔记和恢复工具。
import {Component,Fragment,h,Listen,Prop,State,Watch} from '@stencil/core';
import {liveLibrary} from '../../lib/live-library';
import {selectedItem,selectItem} from '../../lib/research-context';
import {activeRun,requiresReview} from '../../lib/research-records';
import {route,materialInfo,filterMaterials,recordKey,scopeStatus,folios,readingPanels} from '../../lib/appendix';

@Component({tag:'dejiao-workbench',styleUrl:'dejiao-workbench.css',shadow:false})
export class DejiaoWorkbench {
  @Prop() active=false;
  @State() step=0;
  @State() kind='全部';
  @State() query='';
  @State() id='';
  @State() message='';
  @State() tick=0;
  @State() busy=false;
  @State() part=0;
  @State() writing=false;
  @State() preview=0;
  @State() edits:Record<string,string>={};
  private db:object;
  private off:()=>void;
  private get lib(){return liveLibrary.getLibrary();}
  componentWillLoad(){this.off=liveLibrary.subscribe(()=>this.refresh());}
  disconnectedCallback(){this.off?.();}
  @Watch('active') activate(){if(this.active)this.refresh();}
  @Listen('research-selection',{target:'window'})
  @Listen('course-reading-change',{target:'window'})
  refresh(){
    const lib=this.lib;
    if(lib&&this.db!==lib.db){
      this.db=lib.db;this.edits={};this.part=this.preview=0;this.message='';this.query='';this.kind='全部';
    }
    const rows=lib?.items()||[];
    const id=rows.find(item=>item.item_id===selectedItem())?.item_id||rows[0]?.item_id||'';
    if(id!==this.id){this.id=id;this.part=this.preview=0;this.message='';}
    this.tick++;
  }
  private stage(i:number){
    this.step=i;this.writing=false;this.preview=0;this.message='';
  }
  private tool(page:string,title:string){
    return <button onClick={e=>window.dispatchEvent(new CustomEvent('through-tool',{detail:{page,step:this.step+1,trigger:e.currentTarget}}))}>{title} ↗</button>;
  }
  private package(title:string){
    return <button onClick={()=>window.dispatchEvent(new CustomEvent('week04-open-material-package'))}>{title}</button>;
  }
  private saved(key:string){return this.lib.toolRecord(key,{text:''}).text||'';}
  private async save(key:string,text:string){
    if(!text.trim()){this.message='请先写下具体任务或关系理由。';return;}
    const db=this.db;
    this.busy=true;
    try{
      await this.lib.saveToolRecord(key,{text,updated:new Date().toISOString()});
      if(this.db===db){
        const next={...this.edits};delete next[key];this.edits=next;
        if(key===this.key())this.message='已保存到这条题录。';
      }
    }catch{this.message='未能保存，请检查书库。编辑内容仍在本页。';}
    finally{this.busy=false;}
  }
  private key(){return recordKey(this.step===1?'queue':'question',this.id);}
  private editor(){
    const key=this.key(),saved=this.saved(key),text=this.edits[key]??saved;
    const pages=folios(text,98),part=Math.min(this.preview,pages.length-1);
    const label=this.step===1?'阅读接续任务':'问题索引与关系理由';
    const edit=(input:HTMLTextAreaElement)=>{
      const full=pages.map((p,i)=>i===part?input.value:p).join('');
      this.edits={...this.edits,[key]:full};this.message='';
      const newPages=folios(full,98);
      let offset=pages.slice(0,part).join('').length+input.selectionStart,index=0;
      while(index<newPages.length-1&&offset>newPages[index].length)offset-=newPages[index++].length;
      this.preview=index;
      if(input.value!==newPages[index]){
        input.value=newPages[index];input.setSelectionRange(offset,offset);
      }
    };
    return <div class="dj-edit">
      <textarea aria-label={label} disabled={this.busy} value={pages[part]} placeholder={route[this.step][2]} onInput={(e:any)=>{if(!e.isComposing)edit(e.target);}}/>
      <div class="ax-row">{pages.length>1?<select aria-label="编辑段次" onChange={(e:any)=>this.preview=+e.target.value}>
        {pages.map((_,i)=><option value={i} selected={part===i}>第 {i+1} / {pages.length} 段</option>)}</select>:<small>{text!==saved?'有未保存内容':saved?'已入库':'尚未填写'}</small>}
        {this.step===4&&<button onClick={()=>this.writing=false}>回笔记</button>}
        <button class="op-source" disabled={this.busy} onClick={()=>void this.save(key,text)}>保存全文</button></div>
      <small role="status">{this.message||(pages.length>1&&text!==saved?'有未保存的段落。':'按题录保存，换材料后分别记录。')}</small>
    </div>;
  }
  render(){
    const lib=this.lib;
    if(!lib)return <p role="status">{liveLibrary.getState()==='error'?'书库未启动，请核对顶部提示。':'正在读取本机书库…'}</p>;
    const items=lib.items().map(materialInfo);
    const list=filterMaterials(items,this.query,this.kind);
    const current=items.find(m=>m.id===this.id);
    const run=activeRun(lib),step=this.step;
    const title=readingPanels(current?.title||'请先导入材料',88),part=Math.min(this.part,title.length-1);
    const related=run?.input.some(p=>p.itemId===this.id);
    const saved=(i:number)=>!!this.id&&!!this.saved(recordKey(i===1?'queue':'question',this.id)).trim();
    const noteTools=[['D19','核验笔记'],['D20','来源笔记'],['D21','问题卡片'],['D22','关系记录'],['D23','问题索引']];
    const status=scopeStatus(run?.input||[],this.id);
    const stage=()=>{
      if(step===0)return <div class="dj-select">
        <div class="ax-row">
          <input aria-label="搜索题名或备注" value={this.query} placeholder="搜题名或备注" onInput={(e:any)=>this.query=e.target.value}/>
          <select aria-label="材料类型" onChange={(e:any)=>this.kind=e.target.value}>
            {['全部','书库题录','史料','二手文献','教师研究产物'].map(k=><option selected={this.kind===k}>{k}</option>)}
          </select>
        </div>
        {list.length?<select aria-label="选取题录" onChange={(e:any)=>{if(e.target.value)selectItem(e.target.value);}}>
          <option value="" selected={!list.some(m=>m.id===this.id)} disabled>请选择匹配题录</option>
          {list.map((m,i)=><option value={m.id} selected={m.id===this.id}>{i+1} · {m.title}</option>)}
        </select>:<b role="status">无匹配，当前题录未变。</b>}
        <div class="ax-row"><small>{list.length} / {items.length} 条</small>
          <button onClick={()=>{this.kind='全部';this.query='';}}>清空筛选</button>{this.tool('D05','核对原件')}{this.package('材料包')}</div>
        <small>{items.some(m=>m.kind!=='书库题录')?'辨清整期、节选与研究稿。教师稿不作独立史料。':'未见材料包记录。可用公开题录练习，不据此回答德教问题。'}</small>
      </div>;
      if(!current)return <button onClick={()=>this.stage(0)}>先选材料</button>;
      if(step===1||step===4&&this.writing)return this.editor();
      if(step===4)return <div class="dj-select">
        <div class="dj-notes">{noteTools.map(([page,name])=>this.tool(page,name))}
          <button class="op-source" onClick={()=>{this.writing=true;this.preview=0;}}>写关系理由</button></div>
        <small>与主课件共用草稿和卡片。换题录后仍须核对稿内来源。</small>
      </div>;
      if(step===6)return <div class="dj-select">
        <div class="ax-row">{this.tool('D27','试恢复原生包')}{this.package('完整备份与恢复')}</div>
        <small>本题录 · 队列{saved(1)?'已存':'未存'}，关系理由{saved(4)?'已存':'未存'}。{Object.keys(this.edits).length?'请先保存编辑内容。':'确认恢复会替换书库与草稿。'}</small>
      </div>;
      return <div class="dj-select">
        <div class="dj-run" role="status"><b>{status}</b>
          <small>{run?'本轮共 '+run.candidates.length+' 条候选 · '+run.versions.length+' 个人工版 · '+run.reviews.length+' 次复核':'先选页并保存自主重述。'}</small>
          {step===5&&related&&<small>{requiresReview(lib,run)?'本轮依据有变，须复核。':'本轮修订与上次依据一致。'}</small>}
        </div>
        <div class="ax-row">{step===2?<>{this.tool('D19','选页与先读')}{this.tool('D05','看原件')}</>:
          step===3?<>{this.tool('D18','模型阅读')}{this.tool('D19','核验与人工版')}</>:
          <>{this.tool('D26','查修订')}{this.tool('D19','版本与复核')}</>}</div>
        {step===3&&<small>切换题录不会改变冻结范围。私人材料只留本机，勿发送。</small>}
      </div>;
    };
    return <div class="dj-layout">
      <nav aria-label="贯穿步骤">{route.map(([name],i)=><button aria-pressed={String(step===i)} onClick={()=>this.stage(i)}>
        <span>0{i+1}</span>{name}</button>)}</nav>
      <section class="dj-pane">
        <div class="dj-title">
          <div class="ax-row"><small>当前材料 · {current?.kind||'未选'}{current?' · '+lib.documents(this.id).length+' 份附件':''}</small>
            {title.length>1&&<select aria-label="题名段次" onChange={(e:any)=>this.part=+e.target.value}>
              {title.map((_,i)=><option value={i} selected={part===i}>题名 {i+1} / {title.length}</option>)}</select>}
            {step!==0&&<button onClick={()=>this.stage(0)}>换材料</button>}</div>
          <b>{title[part]}</b>
        </div>
        <h2>{route[step][1]}</h2>
        {step>0&&<small>{route[step][2]}</small>}
        {stage()}
      </section>
    </div>;
  }
}
