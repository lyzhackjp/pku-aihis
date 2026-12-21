import { downloadBytes } from "../shared/download";
import { Component, h, State, Element, Listen } from "@stencil/core";
import { liveLibrary, LiveLibraryState } from "../../lib/live-library";
const CHANNEL = "pku-aihis-week04-20261006";

const LIB_STATUS: Record<LiveLibraryState, string> = {
  idle: "书库：未启动",
  booting: "书库：核心与 SQLite 启动中…",
  seeding: "书库：正在核对种子数据…",
  ready: "书库就绪",
  error: "书库错误",
};

@Component({
  tag: "deck-container",
  styleUrl: "deck-container.css",
  shadow: false,
})
export class DeckContainer {
  @Element() el: HTMLElement;
  @State() current = 0;
  @State() overview = false;
  @State() total = 0;
  @State() titles: any[] = [];
  @State() libState: LiveLibraryState = "idle";
  @State() libDetail = "";
  @State() importing = false;
  @State() importRunning = false;
  @State() packageOpen=false;
  @State() tools=false;
  @State() jumpFrom='';
  private jumpTarget='';
  private trigger:HTMLElement;
  private detour:{page:string,stage:number,first:HTMLElement,origin:DeckContainer['origin']};
  @Listen('opening-jump',{target:'window'}) markJump(e:CustomEvent){
    this.detour=this.toolPage||this.firstLink?{page:this.toolPage,stage:this.stage,first:this.firstLink,origin:this.origin}:null;
    this.jumpFrom=e.detail.from;this.jumpTarget=e.detail.to;this.trigger=e.detail.trigger;
  }
  private backToOpening(){
    const target=this.jumpFrom;
    const saved=this.detour;
    this.jumpFrom='';this.detour=null;
    this.firstLink=saved?.first;this.origin=saved?.origin;
    this.go(saved?.page?'D31':target,saved?.page,saved?.stage,!!saved);
    this.focus(this.trigger);
  }
  // D31 lends the viewport to the already-mounted lesson tool. The URL and
  // presenter stay on D31. Keep its return point across a D30 detour.
  @State() toolPage='';
  @State() stage=0;
  private throughButton:HTMLElement;
  private initialized=false;
  private origin:{id:string,page:string,stage:number,button:HTMLElement,jump:string,target:string,trigger:HTMLElement};
  private firstLink:HTMLElement;
  @Listen('through-tool',{target:'window'}) showTool(e:CustomEvent){
    if(this.current!==31)return;
    this.throughButton=e.detail.trigger;
    this.show('D31',e.detail.page,e.detail.step);
  }
  private show(id:string,page='',stage=0){
    this.go(id,page,stage,true);
    requestAnimationFrame(()=>{
      const heading=this.slides.find(s=>s.style.display==='block')?.querySelector<HTMLElement>('header h1');
      if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
    });
  }
  private focus(button:HTMLElement){
    requestAnimationFrame(()=>requestAnimationFrame(()=>button?.focus({preventScroll:true})));
  }
  private leaveTool(){
    this.show('D31');
    this.focus(this.throughButton);
  }
  @Listen('appendix-link',{target:'window'}) fromAppendix(e:CustomEvent){
    if(this.current!==30)return;
    this.firstLink=e.detail.trigger;
    this.show(e.detail.to);
  }
  @Listen('appendix-back',{target:'window'}) returnFromAppendix(){
    const from=this.origin;
    if(this.current!==30)return;
    this.go(from?.id||'D04',from?.page,from?.stage);
    if(from){
      this.jumpFrom=from.jump;this.jumpTarget=from.target;this.trigger=from.trigger;
      this.focus(from.button);
    }
  }
  private returnToEntry(){
    const button=this.firstLink;
    this.firstLink=null;this.show('D30');this.focus(button);
  }
  private slides: HTMLElement[] = [];
  private channel: BroadcastChannel;
  componentDidLoad() {
    this.slides = [...this.el.querySelectorAll("deck-slide")] as HTMLElement[];
    this.total = this.slides.length;
    this.titles = this.slides.map((s) => ({
      id: s.getAttribute("slide-id"),
      title: s.getAttribute("header-title"),
      section: s.getAttribute("kicker"),
    }));
    this.channel = new BroadcastChannel(CHANNEL);
    this.channel.onmessage = (e) => {
      if (e.data.type === "REQUEST") this.sync();
      if (e.data.type === "NAV") this.go(e.data.id);
    };
    this.go(location.hash.slice(1) || "D04");
    this.initialized=true;
    liveLibrary.subscribe((state, detail) => {
      this.libState = state;
      this.libDetail = detail;
    });
    liveLibrary.boot().catch((error) => console.error("书库启动失败", error));
  }
  disconnectedCallback() {
    this.channel?.close();
  }
  private libStatusText() {
    if (this.libState === "ready" && this.libDetail)
      return `${LIB_STATUS.ready} · ${this.libDetail}`;
    if (this.libState === "error" && this.libDetail)
      return `${LIB_STATUS.error}：${this.libDetail}`;
    return LIB_STATUS[this.libState];
  }
  private sync() {
    this.channel?.postMessage({
      type: "STATE",
      index: this.current,
      ...this.titles[this.current],
      next: this.titles[this.current + 1],
      notes: this.slides[this.current]?.getAttribute("notes"),
      total: this.total,
    });
  }
  private go(id: string | number,page='',stage=0,keep=false) {
    const i =
      typeof id === "number" ? id : this.titles.findIndex((s) => s.id === id);
    if (i < 0 || i >= this.slides.length) return;
    const next=this.titles[i].id;
    if(!keep&&next==='D30'&&this.current!==30){
      this.origin={id:this.initialized?this.titles[this.current]?.id||'D04':'D04',page:this.toolPage,stage:this.stage,
        button:this.tools?this.el.querySelector<HTMLButtonElement>('.op-toggle'):document.activeElement as HTMLElement,
        jump:this.jumpFrom,target:this.jumpTarget,trigger:this.trigger};
      window.dispatchEvent(new CustomEvent('appendix-lookup'));
    }
    if(!keep){
      this.firstLink=null;
      if(next!=='D30')this.origin=null;
    }
    this.toolPage=page;this.stage=stage;
    this.tools=false;
    if(this.jumpFrom&&next!==this.jumpTarget)this.jumpFrom='';
    this.current = i;
    this.slides.forEach((s, j) => {
      const shown=page?this.titles[j].id===page:i===j;
      s.style.display = shown ? "block" : "none";
      const workspace=s.querySelector('metadata-split, library-workbench, patchouli-app, pdf-flow-split, frbr-split, requirements-lab, skos-lab, markdown-lab, standalone-lab, zettel-lab') as any;
      if(workspace)workspace.active=shown;
      const dejiao=s.querySelector("dejiao-workbench") as HTMLElement & {active:boolean};if(dejiao)dejiao.active=shown;
    });
    history.replaceState(null, "", "#" + this.titles[i].id);
    this.overview = false;
    this.sync();
  }
  @Listen('week04-open-material-package',{target:'window'}) openMaterialPackage(){if(this.libState==='ready')this.packageOpen=true;}
  @Listen("hashchange", { target: "window" }) hash() {
    this.go(location.hash.slice(1));
  }
  @Listen("keydown", { target: "window" }) key(e: KeyboardEvent) {
    if (e.isComposing || this.el.querySelector('.op-dict[open]')) return;
    if (this.tools && e.key==='Escape' && !this.importing && !this.packageOpen && !this.overview){this.tools=false;return;}
    if(this.packageOpen){if(e.key==='Escape'&&!this.el.querySelector('material-package [aria-busy=true]'))this.packageOpen=false;return;}
    if(this.importing){if(e.key==='Escape'){e.preventDefault();this.importing=false;}return;}
    if(e.key==='Escape'&&!this.overview&&!e.defaultPrevented&&!this.el.querySelector('dialog[open],.model-overlay:not([hidden])')){
      if(this.toolPage){e.preventDefault();this.leaveTool();return;}
      if(this.firstLink){e.preventDefault();this.returnToEntry();return;}
      if(this.current===30){e.preventDefault();this.returnFromAppendix();return;}
    }
    if (
      e
        .composedPath()
        .some((x: any) =>
          x?.matches?.(
            "input,textarea,select,button,a[href],summary,[contenteditable=true]",
          ),
        )
    )
      return;
    if (this.overview && e.key !== "Escape") return;
    const map = {
      ArrowRight: 1,
      PageDown: 1,
      " ": 1,
      ArrowLeft: -1,
      PageUp: -1,
    };
    if (map[e.key]) {
      e.preventDefault();
      this.go(this.current + map[e.key]);
    }
    if (e.key === "Home") this.go(0);
    if (e.key === "End") this.go(this.total - 1);
    if (e.key === "Escape") this.overview = !this.overview;
    if (e.key.toLowerCase() === "p") this.presenter();
    if (e.key.toLowerCase() === "b")
      document.body.classList.toggle("low-power");
  }
  private presenter() {
    const url = new URL(location.href);
    url.searchParams.set("presenter", "1");
    window.open(url.href, "week04-presenter", "width=1150,height=780");
    setTimeout(() => this.sync(), 800);
  }
  private async openImported(documentId:string) {
    this.importing=false;
    this.go('D04');
    for(let frame=0;frame<60;frame++){
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
      const app=this.el.querySelector('deck-slide[slide-id="D04"] patchouli-app') as HTMLPatchouliAppElement;
      if(app?.active){await app.componentOnReady();await app.navigate({page:'reader',documentId,readerSection:'正文',keepDraft:true});return;}
    }
    alert('文献已经入库，请在书库中选择并查看原件。');
  }
  render() {
    return (
      <div class={{'deck-shell':true,'op-shell':true,'op-tools':this.tools}}>
        <div class="deck-top">
          <a href="../">PKU / AI × HISTORY</a>
          <button class="op-toggle" aria-expanded={String(this.tools)} onClick={()=>this.tools=!this.tools}>{this.tools?'收起工具':'课堂工具'}</button>
          <span>第四周 · 文献管理器实验室</span>
          <span class="lib-status" role="status">
            {this.libStatusText()}
          </span>
          <button onClick={() => (this.overview = !this.overview)}>
            课程地图
          </button>
          <button
            onClick={() =>
              window.dispatchEvent(new CustomEvent("open-model-settings"))
            }
          >
            模型接入
          </button>
          <button disabled={this.libState !== 'ready'} class={this.importRunning?'pdf-import-running':''} title={this.importRunning?'识别在后台运行，点击查看进度':'导入自己的PDF'} onClick={()=>this.importing=true}>{this.importRunning?'运行中...':'导入 PDF'}</button>
          <button
            disabled={this.libState !== "ready"}
            title={this.libState !== "ready" ? "点击模型接入，加载活体书库" : "在桌面 Patchouli 中打开此数据库"}
            onClick={() =>
              downloadBytes(liveLibrary.exportSqlite(), "week04-library.sqlite")
            }
          >
            导出 SQLite
          </button>
          <label class="sqlite-open">打开 SQLite<input aria-label="打开 SQLite" type="file" accept=".sqlite,.db" disabled={this.libState !== 'ready'} onChange={async e=>{const input=e.target as HTMLInputElement;try{if(input.files?.[0])await liveLibrary.openSqlite(input.files[0]);}catch(error){alert('数据库读取失败：'+error.message);}finally{input.value='';}}}/></label>
          <a class="importer-link" href="../material-importer/" target="_blank" rel="noopener">通用导入页 ↗</a>
          <button disabled={this.libState!=="ready"} onClick={()=>this.packageOpen=true}>材料包／备份</button>
          <button onClick={()=>this.go("D31")}>德教贯穿</button>
          <button title="随时进入概念解释；再次点击返回原页" onClick={()=>{if(this.current===30)this.returnFromAppendix();else this.go("D30");}}>{this.titles[this.current]?.id==="D30"?"返回原页":"概念附录"}</button>
          <button class="presenter-button" onClick={() => this.presenter()}>备注 ↗</button>
        </div>
        <main>
          <slot />
        </main>
        <material-package opened={this.packageOpen} onPackageClosed={()=>this.packageOpen=false}/>
        <pdf-import-wizard hidden={!this.importing} onImportRunningChanged={event=>this.importRunning=event.detail} onImportClosed={()=>this.importing=false} onImportOpenDocument={event=>void this.openImported(event.detail)}/>
        <nav class="deck-nav">
          <button
            aria-label="上一页"
            disabled={!this.current}
            onClick={() => this.go(this.current - 1)}
          >
            ← 上一页
          </button>
          <span>
            {this.firstLink&&!this.toolPage?<button class="ax-back" onClick={()=>this.returnToEntry()}>回 D30</button>:
              this.toolPage?<button class="ax-back" onClick={()=>this.leaveTool()}>回第 {this.stage} 步</button>:
              this.jumpFrom&&this.titles[this.current]?.id===this.jumpTarget&&<button onClick={()=>this.backToOpening()}>回 {this.jumpFrom}</button>}
            <b>{this.titles[this.current]?.id}</b>　{this.toolPage||((this.current+1)+' / '+this.total)}　
            <span class="nav-hint">方向键翻页 · P 备注 · B 静态</span>
          </span>
          <button
            aria-label="下一页"
            disabled={this.current === this.total - 1}
            onClick={() => this.go(this.current + 1)}
          >
            下一页 →
          </button>
        </nav>
        {this.overview && (
          <div class="overview" role="dialog" aria-label="课程地图">
            <div class="overview-top">
              <h2>从题录到可回查文本</h2>
              <button onClick={() => (this.overview = false)}>关闭 ×</button>
            </div>
            <div class="overview-grid">
              {this.titles.map((s, i) => (
                <button
                  class={i === this.current ? "selected" : ""}
                  onClick={() => this.go(i)}
                >
                  <small>
                    {s.id} · {s.section}
                  </small>
                  <strong>{s.title}</strong>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
}
