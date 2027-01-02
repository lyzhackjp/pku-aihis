// 候选，未经教师确认。仅使用公开导出和构造的练习输入。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=name=>readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8');
const ctx={window:{Deck:{esc:s=>String(s??'').replaceAll('<','&lt;'),register:(tag,c)=>ctx.C=c},addEventListener(){}},
  HTMLElement:class{}, document:{addEventListener:(type,f)=>{if(type==='change')ctx.load=f;}}};
for(const match of read('index.html').matchAll(/script defer src="([^"]+)"/g)){
  if(!match[1].startsWith('vendor'))vm.runInNewContext(read(match[1]),ctx);
}
const W=ctx.window.W14,{D,reading:{initial,screen,align,update,tabs}}=W;
const show=(id,view,fields)=>screen({...initial(id),view,...fields});
for(const [id,views] of Object.entries(tabs)){
  for(const view of [...Object.keys(views),'record','folder','card','glossary'])test(id+' · '+view,()=>{
    const html=show(id,view,{aux:views[view]?null:{name:view}});
    assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);
    assert.ok(html.includes('study'));
  });
  test(id+' 重挂保留状态',()=>{
    const page=new ctx.C();
    page.getAttribute=()=>id;page.addEventListener=()=>{};page.connectedCallback();
    const state=page.readingState;assert.equal(state.id,id);
    page.connectedCallback();assert.equal(state,page.readingState);
  });
}
test('名单、召回与阅读笔记分别计数',()=>{
  assert.match(show('D03L','home'),/2<\/strong> \/ 10 篇检到/);
  assert.match(show('D03L','home',{rec:'09'}),/L13/);
  assert.equal(D.S2L.check.reduce((n,c)=>n+c.points,0),140);
  assert.equal(D.S2L.table.length,200);
  assert.equal(D.S2L.table_n,244);
  assert.match(show('D03L','matrix'),/有记录 5 \/ 10/);
});
for(const a of D.S2L.axes)for(const r of D.S2L.rows)test(a.id+' '+r.id+' 矩阵、版本、笔记',()=>{
  const s=initial('D03L');
  for(const [k,v] of [['ax',a.id],['rel',r.relation],['book',r.id],['view','matrix']])update(s,k,v);
  assert.ok(screen(s).includes(Array.from(r.cells[a.id]||'没有记录').slice(0,40).join('')));
  update(s,'view','point');
  for(const [i,p] of D.S2L.notes[r.id].points.entries()){
    update(s,'line',i);assert.ok(screen(s).includes(p.point));
  }
  update(s,'rel',r.relation==='背景'?'对照':'背景');
  assert.equal(s.line,0);assert.notEqual(s.book,r.id);
  assert.equal(D.S2L.rows.find(u=>u.id===s.book).relation,s.rel);
});
for(const x of D.S2X.rows)test('转引 '+x.claim_id,()=>{
  const s=initial('D03X');
  update(s,'event',Object.keys(D.S2X.events).find(k=>D.S2X.events[k].includes(x.claim_id)));
  assert.ok(screen(s).includes(x.source_url)&&screen(s).includes(x.final_reason));
  update(s,'outcome',x.verdict==='支持'?'无法核':'支持');
  assert.match(screen(s),/没有交集/);update(s,'clear','');assert.equal(s.event,'');
});
for(let i=1;i<=7;i++)for(const think of ['all','on','off'])test('P'+i+' '+think,()=>{
  const s=initial('D04');
  update(s,'period','P'+i);update(s,'think',think);
  const rows=D.S2.claims.filter(c=>c.batch.startsWith('P'+i)&&(think==='all'||c.thinking===think));
  if(!rows.length)return assert.match(screen(s),/本组没有主张/);
  assert.ok(screen(s).includes('<strong>'+rows.length+'</strong> 条'));
  update(s,'view','detail');
  for(const c of rows){
    update(s,'claim',c.claim_id);
    const html=screen(s);assert.ok(html.includes(c.quote)&&html.includes(c.claim)&&html.includes(c.attribution));
    if(!c.speechURL)assert.match(html,/无发言链接/);
  }
  const r=rows.at(-1);
  update(s,'attr',r.attribution==='本人主张'?'说明制度现状':'本人主张');
  assert.match(screen(s),/待回原页/);
  update(s,'undo');assert.doesNotMatch(screen(s),/待回原页/);
});
test('不同分母',()=>{
  const html=show('D04','length',{period:'P7',think:'off'});
  assert.match(html,/24 \/ 704/);assert.match(html,/54 \/ 172/);
});
test('增删、换字与转义',()=>{
  assert.equal(align('甲乙丙','甲新乙丙').now,'甲<mark>新</mark>乙丙');
  assert.equal(align('甲𠮷乙','甲乙').old,'甲<mark>𠮷</mark>乙');
  assert.equal(align('あ','ア').old,'<mark>あ</mark>');
  assert.equal(align('甲','<甲').now,'<mark>&lt;</mark>甲');
});
for(const o of D.S3O)test('识读 '+o.证据号,()=>{
  const s=initial('D05');update(s,'cat',o.类别);update(s,'ocr',o.证据号);
  assert.ok(screen(s).replaceAll(/<\/?mark>/g,'').includes(o.第二识读.text));
  update(s,'view','locate');assert.ok(screen(s).includes('PDF 页序 '+o.原图.pages[o.原图.found_on_page-1]));
  update(s,'view','edit');s.draft[s.ocr]=' ';assert.match(screen(s),/空白不作修订/);
  s.draft[s.ocr]='新'+o.原始识读.text;assert.match(screen(s),/人工修订/);
  update(s,'reset');assert.doesNotMatch(screen(s),/人工修订/);
});
test('165 份证据逐项改用途与许可，原表保持不变',()=>{
  const copy=JSON.stringify(D.S3.evidence),s=initial('D06');
  for(const e of D.S3.evidence){
    update(s,'eid',e.证据号);update(s,'use',e.用途==='直引'?'间接':'直引');
    assert.match(screen(s),/公开包<strong>165/);
    for(const [v,name] of [['受限','本机包'],['未刊','未入包']]){
      update(s,'lic',v);assert.ok(screen(s).includes(name+'<strong>1</strong><b>'+s.eid));
    }
    update(s,'revert');assert.match(screen(s),/直引 152，间接 13/);
  }
  assert.equal(copy,JSON.stringify(D.S3.evidence));
});
test('构造包，坏条目不得替换原件',async()=>{
  W.emit=()=>{};
  const load=entries=>ctx.load({target:{matches:()=>true,dataset:{w14Pack:'D03L'},files:[{text:async()=>JSON.stringify({format:'w14-pack/v1',entries})}]}});
  const core={diagnosis:'构造诊断',paper_marked:'构造正文'};
  const good={...core,lit_quotes:{'05':[{quote:'<示例>'}]},lit_s6:['构造段'],xc_rows:{C001:{study:'甲',claim:'测试转述'}}};
  await load(good);
  for(const bad of [null,[],{},{lit_s6:['缺必读文本']},{...core,lit_quotes:{'05':'文本'}},{...core,lit_s6:[false]},{...core,xc_rows:{C001:{}}},{...core,apiKey:'fixture'}]){
    await load(bad);assert.equal(W.packOK,false);
    assert.match(show('D03L','point'),/&lt;示例/);assert.match(show('D03X','source'),/测试转述/);
  }
  W.pack=null;
});

test('06b 读到第二段，查词和换词不重置原位',()=>{
  const s=initial('D03L');
  for(const [k,v] of [['view','matrix'],['ax','A3'],['book','06b'],['part',1]])update(s,k,v);
  const text=screen(s);assert.match(text,/2 \/ 2/);
  for(const [k,v] of [['brief',0],['term',3],['dir',1],['brief',0]])update(s,k,v);
  assert.equal(screen(s),text);
  update(s,'book','06a');assert.equal(s.part,0);
});

test('长短引和转述可逐段读全，换条回到首段',()=>{
  const q='授業用の照合文。'.repeat(32)+'末字',x='讲读记录。'.repeat(32)+'尾字';
  W.pack={lit_quotes:{'06b':[null,null,null,{quote:q}]},xc_rows:{C001:{study:'课堂构造',claim:x}}};
  try{
    for(const [id,view,want,step,limit] of [['D03L','point','短引 · '+q,'line',48],['D03X','source','课堂构造 · '+x,'case',60]]){
      const s=initial(id);update(s,'view',view);
      if(id==='D03L'){update(s,'book','06b');update(s,'line',3);assert.match(screen(s),/整组 · 所标页 14/);}
      let out='';
      for(let i=0;out.length<want.length&&i<20;i++){
        update(s,'part',i);
        const part=screen(s).match(/<p class="excerpt">([^<]+)<\/p>/)[1];
        assert.ok(part.length<=limit);out+=part;
      }
      assert.equal(out,want);
      update(s,step,id==='D03L'?4:'C002');assert.equal(s.part,0);
    }
    assert.ok(show('D03X','debate').includes(D.S2X.scope));
  }finally{W.pack=null;}
});
test('课堂修订可对读完整的 120 字，保留原始记录',()=>{
  const s=initial('D05');update(s,'view','edit');update(s,'ocr','E002');
  const original=D.S3O.find(r=>r.证据号==='E002').原始识读.text;
  s.draft.E002='照合用'.repeat(40);
  const html=screen(s).replaceAll(/<\/?mark>/g,'');
  assert.ok(html.includes(original)&&html.includes('照合用'.repeat(40)));
  assert.match(html,/maxlength="120"/);
  update(s,'reset');assert.ok(screen(s).includes(original));
});
