import { Component, h, State, Prop, Element, Listen, Watch, Method } from '@stencil/core';
import { liveLibrary } from '../../lib/live-library';
import { CARD_SOURCES, SEED_CARDS, ReadingCard, noteUri, cardMarkdown, isExactEvidence } from '../../lib/card-box';
import { cardMarkdownView } from '../shared/card-markdown';
import {parts} from '../../lib/opening';
import {addressProblem} from '../../lib/records';
import {cardText} from '../../lib/notebook';
import {cutText} from '../../lib/reading';

type Phase = 'box' | 'taking' | 'card' | 'returning' | 'filing' | 'burning';
const STORAGE = 'week04-cardbox-v1';
const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

@Component({ tag: 'zettel-lab', styleUrl: 'zettel-lab.css', shadow: false })
export class ZettelLab {
  @Element() el: HTMLElement;
  @Prop() active = true;
  @State() cards: ReadingCard[] = [...SEED_CARDS];
  @State() current: ReadingCard;
  @State() phase: Phase = 'box';
  @State() field=0;
  @State() part=0;
  @State() guide=0;
  @State() isDraft = false;
  @State() editing = false;
  @State() message = '';
  @State() sourceUri = '';

  @State() sourceDocument = '';
  @State() sourcePage = 1;
  @State() sourceRevision = '';
  @State() libraryReady = false;
  @State() rackPage = 0;
  private off: () => void;
  private timer: ReturnType<typeof setTimeout>;
  private originId = '';

  private get visibleCards() { return this.cards.slice(this.rackPage * 3, this.rackPage * 3 + 3); }
  private get animating() { return ['taking', 'returning', 'filing', 'burning'].includes(this.phase); }
  private duration(ms: number) { return matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('low-power') ? 30 : ms; }
  private savedCards() {
    const cards=[...SEED_CARDS];
    try {
      const saved=JSON.parse(localStorage.getItem(STORAGE)||'[]');
      if(Array.isArray(saved))for(const card of saved){
        if(!validId.test(card.id)||cards.some(c=>c.id===card.id)||typeof card.title!=='string'||typeof card.body!=='string'||!Array.isArray(card.citations)||!card.citations.length||!card.citations.every(c=>typeof c.reason==='string'&&c.reason.trim()&&typeof c.label==='string'&&isExactEvidence(c.uri)))continue;
        cards.push(card);
      }
    }catch { /* Preserve authored cards if a stored draft is unreadable. */ }
    return cards;
  }
  @Listen('week04-cardbox-change',{target:'window'}) peer(){if(!this.isDraft&&!this.animating)this.cards=this.savedCards();this.rackPage=Math.min(this.rackPage,Math.floor((this.cards.length-1)/3));}
  @Listen('storage',{target:'window'}) storage(e:StorageEvent){if(e.key===STORAGE)this.peer();}
  @Watch('active') activate(){if(this.active)this.peer();}
  @Method() async confirmLeave(){if(this.isDraft)return confirm('这张新卡片尚未放入卡片盒。确认放弃并切换？');return true;}
  componentWillLoad() {
    this.cards=this.savedCards();
    this.off = liveLibrary.subscribe(state => this.libraryReady = state === 'ready');
    window.addEventListener('keydown', this.key, true);
  }
  disconnectedCallback() { this.off?.(); clearTimeout(this.timer); window.removeEventListener('keydown', this.key, true); }
  private key = (event: KeyboardEvent) => {
    if (this.el.closest('deck-slide')?.querySelector('dialog[open]')||!this.active || event.key !== 'Escape' || this.phase === 'box' || event.isComposing || this.el.closest('deck-slide')?.style.display === 'none') return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (this.animating) return;
    if (this.sourceUri) this.closeSource(); else if (this.isDraft) this.message='新卡尚未保存。点取消丢弃，或继续填写。'; else this.putBack();
  };
  private after(ms: number, action: () => void) { clearTimeout(this.timer); this.timer = setTimeout(action, this.duration(ms)); }
  private take(card: ReadingCard) {
    if (this.animating || this.isDraft) return;
    this.rackPage = Math.floor(this.cards.findIndex(item => item.id === card.id) / 3);
    this.originId = card.id; this.current = card; this.isDraft = false; this.field=0; this.part=0; this.message = ''; this.sourceUri = ''; this.phase = 'taking';
    this.after(650, () => { this.phase = 'card'; this.focusReturn(); });
  }
  private focusReturn() { requestAnimationFrame(() => (this.el.querySelector('.cb-return') as HTMLButtonElement)?.focus({ preventScroll: true })); }
  private finish(message = '') {
    this.current = null; this.isDraft = false; this.editing = false; this.field=0; this.part=0; this.sourceUri = ''; this.phase = 'box'; this.message = message;
    requestAnimationFrame(() => (this.el.querySelector(`[data-card-id="${this.originId}"]`) as HTMLButtonElement || this.el.querySelector('.cb-create') as HTMLButtonElement)?.focus({ preventScroll: true }));
  }
  private putBack() { if (this.animating || this.isDraft) return; this.phase = 'returning'; this.after(600, () => this.finish()); }
  private create() {
    if (this.animating || this.isDraft) return;
    this.originId = ''; this.current = { id: crypto.randomUUID(), title: '', body: '', citations: [{ label: '', uri: '', reason: '' }] };
    this.isDraft = true; this.editing = true; this.field=0; this.part=0; this.message = ''; this.sourceUri = ''; this.phase = 'taking';
    this.after(650, () => { this.phase = 'card'; requestAnimationFrame(() => (this.el.querySelector('textarea[aria-label="卡片问题"]') as HTMLInputElement)?.focus({ preventScroll: true })); });
  }
  private update(key: 'title' | 'body', value: string) { this.current = { ...this.current, [key]: value }; this.message = ''; }
  private citation(key: 'uri' | 'reason', value: string) {
    const source = CARD_SOURCES.find(source => source.uri === value);
    this.current = { ...this.current, citations: [{ ...this.current.citations[0], [key]: value, ...(key === 'uri' ? { label: source?.label || '文档出处' } : {}) }] }; this.message = '';
  }
  private file() {
    if (this.animating || !this.isDraft) return;
    const card: ReadingCard = { ...this.current, title: this.current.title.trim(), body: this.current.body.trim(), citations: this.current.citations.map(c => ({ ...c, uri: c.uri.trim(), reason: c.reason.trim() })) };
    try {
      if (!card.title || !/[？?]$/.test(card.title)) throw Error('请用一个以问号结尾的问题作标题。');
      if (!card.body) throw Error('请写下卡片内容。');
      if (!card.citations[0].reason) throw Error('请说明为什么引用这份材料。');
      if (addressProblem(card.citations[0].uri)||!isExactEvidence(card.citations[0].uri)) throw Error('出处需要精确的 texts VFS 链接，包含页序、rev 与 box。');
      if (!this.libraryReady) throw Error('文献库尚未就绪，请稍后核对出处。');
      const lib = liveLibrary.getLibrary();
      if (!lib.fetch(card.citations[0].uri).text.trim()) throw Error('引用定位的段落没有文字。');
      // Notes are stored independently: this code never writes SQLite records.
      for (const match of card.body.matchAll(/\[[^\]]+\]\((patchouli:\/\/[^\s)]+)\)/g)) {
        const uri = new URL(match[1]);
        if (uri.hostname === 'texts') { if (addressProblem(match[1]) || !isExactEvidence(match[1]) || !lib.fetch(match[1]).text.trim()) throw Error('正文中的文档引用也需要精确的页序、rev 与 box。'); }
        else if (uri.hostname === 'notes') { if (!this.cards.some(item => noteUri(item.id) === match[1]) && noteUri(card.id) !== match[1]) throw Error('正文中的卡片地址不在这个卡片盒中。'); }
        else throw Error('卡片引用只接受 texts 或 notes VFS 地址。');
      }
      const next = [...this.savedCards(), card];
      localStorage.setItem(STORAGE, JSON.stringify(next.filter(item => !SEED_CARDS.some(seed => seed.id === item.id))));
      window.dispatchEvent(new CustomEvent('week04-cardbox-change'));
      this.current = card; this.cards = next; this.originId = card.id; this.editing = false; this.phase = 'filing';
      this.rackPage = Math.floor((next.length - 1) / 3);
      this.after(700, () => this.finish('新卡片已放入卡片盒'));
    } catch (error) { this.message = error.message; }
  }
  private cancel() { if (this.animating || !this.isDraft) return; this.editing = false; this.field=0; this.part=0; this.phase = 'burning'; this.after(1200, () => this.finish('卡片已丢弃')); }
  private open = (uri: string) => {
    if (this.animating) return;
    if (uri.startsWith('patchouli://notes/')) {
      const card = this.cards.find(card => noteUri(card.id) === uri);
      if (!card) { this.message = '这张卡片尚未放入盒中。'; return; }
      if (card.id === this.current?.id) return;
      if (this.isDraft) { this.message = '请先放入或取消新卡片。'; return; }
      this.phase = 'returning'; this.after(500, () => { this.phase = 'box'; this.take(card); }); return;
    }
    try {
      if (!this.libraryReady) throw Error('文献库尚未就绪。');
      if (addressProblem(uri)||!isExactEvidence(uri)) throw Error('引用需要包含页序、rev 与 box。');
      const parsed = new URL(uri), result = liveLibrary.getLibrary().fetch(uri), match = parsed.pathname.match(/^\/([^/]+)\/page-(\d+)\.md$/);
      const lib=liveLibrary.getLibrary();
      const doc=lib.rows('select * from document_instances where document_instance_id=?',[match[1]])[0];
      if(!result.text.trim()||!lib.files[doc?.file_asset_id])throw Error('请核对原件和引用段落。');
      this.sourceDocument = match[1]; this.sourcePage = Number(match[2]); this.sourceRevision = parsed.searchParams.get('rev'); this.sourceUri = uri; this.message = '';
      requestAnimationFrame(()=>this.el.querySelector<HTMLElement>('.op-reader button')?.focus({preventScroll:true}));
    } catch (error) { this.message = error.message; }
  };
  private closeSource() { this.sourceUri = ''; requestAnimationFrame(()=>this.el.querySelector<HTMLElement>('.nb-back')?.focus({preventScroll:true})); }
  private export() {
    const url = URL.createObjectURL(new Blob([cardMarkdown(this.current)], { type: 'text/markdown;charset=utf-8' })), anchor = document.createElement('a');
    anchor.href = url; anchor.download = this.current.id + '.md'; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  private tabs(names:string[],index:number,fn:(i:number)=>void){
    return <div class="op-choices" role="group" aria-label="卡片内容">{names.map((name,i)=>
      <button aria-pressed={String(index===i)} disabled={this.animating} onClick={()=>fn(i)}>{name}</button>)}</div>;
  }
  private selectField(i:number){this.field=i;this.part=0;this.message='';}
  private box(){
    const guide=[
      ['固定地址','记住一张卡的地址。再放入新卡，旧卡仍可按原地址找到。'],
      ['未来用途','哪一次讨论还会用到这张卡？用未来的问题决定存放位置。'],
      ['选择性引用','取出第 04 张，沿正文链接读第 03 张。两张卡为何相连？'],
      ['稀疏索引','只选少量关键词作为入口。进入后，再沿引用追读其他卡片。']
    ];
    const page=this.rackPage,total=Math.ceil(this.cards.length/3);
    return <div class="nb-cabinet">
      <aside class="id-stack">
        <h2>下次从哪里找到它？</h2>
        {this.tabs(['地址','用途','引用','索引'],this.guide,i=>this.guide=i)}
        <div class="nb-tip"><b>{guide[this.guide][0]}</b><p>{guide[this.guide][1]}</p></div>
        <small>据讲义 §4.2 引 Schmidt（2018） · 预置卡片为教学示例</small>
      </aside>
      <section class="id-stack">
        <div class="op-line"><b>问题卡　{this.cards.length} 张</b><button class="op-source cb-create" onClick={()=>this.create()}>＋ 创建卡片</button></div>
        <div class="nb-drawer">{this.visibleCards.map((card,i)=>
          <button key={card.id} data-card-id={card.id} aria-label={'取出卡片：'+card.title} onClick={()=>this.take(card)}>
            <b>{String(page*3+i+1).padStart(2,'0')}</b>
            <span>{parts(card.title,48)[0]}{parts(card.title,48).length>1?'… 取出读全题':''}</span>
          </button>)}</div>
        <div class="op-line"><button disabled={!page} onClick={()=>this.rackPage--}>前一组</button>
          <span>{page+1} / {total}</span><button disabled={page+1>=total} onClick={()=>this.rackPage++}>后一组</button></div>
        {this.message&&<small role="status">{this.message}</small>}
      </section></div>;
  }
  private write(){
    const c=this.current,ref=c.citations[0];
    const names=['问题','正文','出处','理由'];
    return <div class="id-stack">
      {this.tabs(names,this.field,i=>this.selectField(i))}
      {!this.field?<label>以问号结尾，写下一个独立的问题
        <textarea aria-label="卡片问题" value={c.title} onInput={(e:any)=>this.update('title',e.target.value)}/></label>:
      this.field===1?<label>自己的理解 · Markdown
        <textarea aria-label="卡片Markdown内容" value={c.body} onInput={(e:any)=>this.update('body',e.target.value)}/></label>:
      this.field===2?<div class="rd-scope">
        <select aria-label="选择卡片引用材料" onChange={(e:any)=>this.citation('uri',e.target.value)}>
          <option value="" selected={!CARD_SOURCES.some(o=>o.uri===ref.uri)}>选择预置段落，或粘贴精确地址</option>
          {CARD_SOURCES.map(o=><option value={o.uri} selected={o.uri===ref.uri}>{o.label}</option>)}</select>
        <textarea aria-label="卡片引用VFS" placeholder="地址须有页序、rev、box" value={ref.uri} onInput={(e:any)=>this.citation('uri',e.target.value)}/>
        <button class="nb-back" disabled={!ref.uri} onClick={()=>this.open(ref.uri.trim())}>核对原页</button></div>:
      <label>这段材料怎样回应问题？
        <textarea aria-label="卡片引用理由" value={ref.reason} onInput={(e:any)=>this.citation('reason',e.target.value)}/></label>}
    </div>;
  }
  private read(){
    const c=this.current,ref=c.citations[0];
    const items=['正文','固定地址','选择性引用','明确理由'];
    const content=[c.body,noteUri(c.id),c.title,ref.reason][this.field]||'尚未填写';
    const chunks=cutText(this.field===0?cardText(content):content,126,4);
    const i=Math.min(this.part,chunks.length-1);
    const links=Array.from(new Set([...c.body.matchAll(/\[[^\]]+\]\((patchouli:\/\/(?:notes|texts)\/[^\s)]+)\)/g)].map(m=>m[1])));
    return <div class="id-stack">
      {this.tabs(items,this.field,k=>this.selectField(k))}
      <div class="nb-paper">
        <small>{['我的理解','卡片地址 · 可复制','什么问题把我带到这里？','引用理由'][this.field]}</small>
        {this.field===0?<div>{cardMarkdownView(chunks[i],this.open)}</div>:<p><mark>{chunks[i]}</mark></p>}
      </div>
      {chunks.length>1&&<div class="op-line"><button disabled={!i} onClick={()=>this.part--}>上一段</button>
        <span>{i+1} / {chunks.length}</span><button disabled={i===chunks.length-1} onClick={()=>this.part++}>下一段</button></div>}
      {!this.field&&links.length>0&&<select aria-label="追读正文链接" onChange={(e:any)=>{const u=e.target.value;e.target.value='';if(u)this.open(u);}}>
        <option value="">沿引用追读 →</option>{links.map((u,k)=><option value={u}>{k+1} · {this.cards.some(c=>noteUri(c.id)===u)?'第 '+String(this.cards.findIndex(c=>noteUri(c.id)===u)+1).padStart(2,'0')+' 张卡片':'核对所引地址'}</option>)}</select>}
      <div class="op-line"><small>{ref.label||'待选出处'}</small>
        <button class="nb-back" disabled={!ref.uri} onClick={()=>this.open(ref.uri)}>核对原页</button></div>
    </div>;
  }
  render(){
    if(this.sourceUri)return <section class="op-pane op-reader" aria-label="卡片出处">
      <div class="op-line"><button onClick={()=>this.closeSource()}>← 返回当前卡片</button><b>PDF 序 {this.sourcePage}</b></div>
      <pdf-reader documentId={this.sourceDocument} pageNumber={this.sourcePage} workspace={true} revisionId={this.sourceRevision} evidenceUri={this.sourceUri}/>
    </section>;
    if(!this.current)return this.box();
    const draft=this.isDraft;
    return <div class="nb-card rec-work id-work rd-work">
      <section class={'op-pane cb-'+this.phase} data-note-uri={noteUri(this.current.id)}>
        <div class="op-line">
          {draft?<b>新问题卡</b>:<button class="cb-return" disabled={this.animating} onClick={()=>this.putBack()}>← 放回</button>}
          {draft?<button onClick={()=>{this.editing=!this.editing;this.selectField(0);}}>{this.editing?'查看卡片':'继续书写'}</button>:
            <button onClick={()=>this.export()}>下载 .md</button>}</div>
        {!draft&&<b>{parts(this.current.title,60)[0]}{parts(this.current.title,60).length>1?'… 见选择性引用':''}</b>}
        {draft&&this.editing?this.write():this.read()}
        {draft&&<div class="op-line"><button onClick={()=>this.cancel()}>取消</button><button class="op-source" disabled={this.animating} onClick={()=>this.file()}>放入卡片盒</button></div>}
        {this.message&&<small role="status">{this.message}</small>}
      </section>
    </div>;
  }
}
