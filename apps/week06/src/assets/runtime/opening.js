import {endTools,isEnd,endBody,endRecord,endWords,endOp,endHydrate} from './closing.js';
import {proofTools,proofWords,isProof,proofBody,proofOp,proofHydrate} from './collation.js';
import {routeTools,routeWords,isRoute,routeBody,routeOp,routeHydrate,routeRecord,routeAvailable} from './routes.js';
// 第六周 D00–D04，候选，未经教师确认。
import {readingTools,readingWords,isReading,readingBody,readingOp,readingHydrate,readingDefaults} from './reading.js';
import {state,save,addRecord} from './storage.js';
import * as S from './services.js';
import {regionBBox} from '../modules/ocr/record.mjs';
import {normalizeClass} from '../modules/ocr/class-map.mjs';
import {compareReplay} from '../modules/ocr/replay-compare.mjs';
import {decodedPositions,variantPosition} from '../modules/ocr/candidate-focus.mjs';
import {viewer,hydrateViewer} from './v5/viewer.js';
import {STAGES,loadTraces,drawSvg,drawHeat} from './v5/d04.js';
import {PUBLIC_ISSUES,LOCAL_ISSUES} from './v5/d01.js';
import {choose,pageKey,chunks,windowed,cases,example,threshold,marked,openPanel,closePanel,cutPart} from './opening-core.mjs';

const {DATA,esc:E,download}=window.Deck;
const ndl='ndlocr-lite',pp='pp-ocrv6';
const pub=DATA.sources.find(s=>s.id==='shide_public');
const terms=DATA.glossary.categories.flatMap(g=>g.terms);
const sourceOf=id=>S.materialSources().find(s=>s.id===id);
const same=()=>S.currentRecords().filter(r=>!r.engine.params?.experiment);
const list=(items,k,v)=>items.map(([id,label])=>btn(k,id,label,String(id)===String(v))).join('');
const btn=(k,id,label,on=false,extra='')=>`<button data-op="${k}" data-val="${E(id)}" ${on?'aria-pressed="true"':''} ${extra}>${E(label)}</button>`;
const sel=(k,items,v,label)=>`<select aria-label="${label}" data-op="${k}">${items.map(([id,t])=>`<option value="${E(id)}" ${String(id)===String(v)?'selected':''}>${E(t)}</option>`).join('')}</select>`;
const row=s=>`<div class="folio-row">${s}</div>`;
const note=s=>`<p class="folio-note">${E(s)}</p>`;
const spread=(a,b,cl='')=>`<div class="folio-pair ${cl}"><div class="folio-plate">${a}</div><section class="folio-detail">${b}</section></div>`;
const pane=(heading,body)=>`<section class="folio-sheet"><h2>${E(heading)}</h2>${body}</section>`;
const frac=n=>n==null?'未提供':Number(n).toFixed(3);
const ranges=(k,at,n,label)=>row(btn(k,at-1,'上'+label,false,at<=0?'disabled':'')+`<b>${at+1} / ${n}</b>`+btn(k,at+1,'下'+label,false,at+1>=n?'disabled':''));
function readParts(v,k,items,title=''){
  const {at,pages,items:[text]}=windowed(items,v[k],1);
  return `${title?`<h3>${E(title)}</h3>`:''}<p class="folio-text">${E(text)}</p>${pages>1?ranges(k,at,pages,'一段'):''}`;
}
function showCrop(url,im,b,turn=false){
  if(!b||b[2]<=0||b[3]<=0)return note('该区域没有可裁切的矩形。');
  const [x,y,w,h]=b,width=turn?h:w,height=turn?w:h;
  return `<svg role="img" aria-label="原页裁切${turn?'，已转向':''}" viewBox="0 0 ${turn?h:w} ${turn?w:h}" class="folio-cut">
    <svg width="${width}" height="${height}" overflow="hidden" style="overflow:hidden">
    <image transform="${turn?`translate(0 ${w}) rotate(-90)`:''} translate(${-x} ${-y})" width="${im.width}" height="${im.height}" href="${E(url)}"/></svg>
    <rect width="${width}" height="${height}" fill="none" stroke="#a54025" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>`;
}
function record(l){
  if(isRoute(l))return routeRecord(l,same());
  const v=l.v,id=state.material?.image.sha256;
  const preferred=l.p.id==='D07'||l.p.id==='D09'&&state.material?.image.source.material_id!=='shide'?pp:ndl;
  const selected=choose(same(),id,v.wanted?.[id],v.recordEngine||(isEnd(l)?pp:preferred));
  return isEnd(l)?endRecord(l,selected):selected;
}
function pick(v,r){
  (v.wanted||={})[r.image.sha256]=pageKey(r);
  v.recordEngine=r.engine.name;
}
const scope=(v,r)=>((v.selections||={})[pageKey(r)]||={});
function engineLabel(r){
  return r.engine.name===ndl?'NDL':r.engine.name===pp?'PP':r.engine.name;
}
const mode=r=>r.replayed_at?'导入回放':r.default_replay?'课前回放':r.engine.run_mode;
const current=l=>l.closest('deck-slide').classList.contains('current');
export const openingPage=l=>isEnd(l)||isProof(l)||isRoute(l)||isReading(l)||/^D0[0-4]$/.test(l.p.id);
async function defaults(l){
  if(isReading(l))await readingDefaults(l);
  if(state.material?.image.sha256!==pub.sha256)return;
  for(const name of l.p.id==='D11'?[ndl,pp,'dots.ocr']:[ndl,pp]){
    if(same().some(r=>r.default_replay&&!r.replayed_at&&r.engine.name===name))continue;
    const r=await S.loadDefaultRecord(name);
    if(r.image.sha256!==pub.sha256||!current(l))return;
    if(!same().some(t=>pageKey(t)===pageKey(r)))await addRecord(r);
  }
}
export async function prepareOpening(l){
  if(l.p.id==='D25'){
    const deck=l.closest('deck-container');
    deck.returnTo.concepts||='D24';
    return;
  }
  if(['D10','D19','D23'].includes(l.p.id))return;
  if(isEnd(l)){
    if(!state.material)await S.ensurePageMaterial(l.p,l.v);
    if(state.material?.image.sha256===pub.sha256&&!same().some(x=>x.default_replay==='shide-1926-default-record.json.gz'))await addRecord(await S.loadDefaultRecord(pp));
    return;
  }
  if(l.p.id==='D04'){await loadTraces(l);return;}
  if(l.p.id==='D00'){
    l.titleRun ||= await S.loadDefaultRecord(ndl);
    if(l.titleRun.image.sha256!==pub.sha256)throw Error('标题记录与原页不符');
    return;
  }
  if(!current(l))return;
  await S.ensurePageMaterial(l.p,l.v);
  await defaults(l);
}
function start(l){
  const x=l.titleRun?.regions.find(y=>y.id==='line-0');
  if(!x)return pane('标题记录未载入',btn('retry','','重试'));
  const q=l.v.query||'史德',hit=x.text.includes(q);
  return spread(`<div class="folio-front"><img alt="章學誠《史德》首页" src="assets/materials/${pub.file}">${showCrop('assets/materials/'+pub.file,l.titleRun.image,regionBBox(x))}</div>
    ${note('章學誠《文史通義》 · 商務印書館 1926 年本 · 印 141 ／ PDF 序 161')}`,
  `<div class="folio-eyebrow">第五周的检索结果，能直接引用吗？</div><h2>一行电子文本，<br>从哪一页来？</h2>
    <p>第五周用的是上海書店 1988 年影印本的机器识读。这里换用 1926 年本，试着只检索标题。</p>
    ${row(list([['史德','查「史德」'],['史徳','查「史徳」']],'query',q))}
    <p class="folio-answer" aria-live="polite">标题读作「${E(x.text)}」 · ${hit?'命中':'未命中'}</p>
    ${note('NDLOCR-Lite · 2026-10-21 回放 · 逐字匹配，保留字形差异')}${btn('origin','','核对版本与原页')}`,'folio-cover');
}
function dictionary(l){
  const v=l.v,t=terms.find(x=>x.term===v.term)||terms[0],f=t.fields;
  const pages=[['释义',f.problem],['课堂',f.classroom],['辨析',f.confusion],['史料用例',f.history],...t.paragraphs.map(x=>['详解',x])].filter(([,x])=>x).flatMap(([h,x])=>chunks(x,96).map(s=>[h,s]));
  const {at,items:[[title,text]]}=windowed(pages,v.wordPart,1);
  return pane('概念表',row(sel('term',terms.map(x=>[x.term,x.term]),t.term,'选择概念')+btn('back','','返回原处'))+
    `<h3>${E(t.term)}</h3>${note(f.alias+' · '+f.where)}<p class="folio-eyebrow">${title}</p><p class="folio-text">${E(text)}</p>`+
    ranges('wordPart',at,pages.length,'一段')+
    (l.p.id===t.first_slide?btn('back','first','回到首次出现页 '+t.first_slide):`<a target="_blank" rel="noopener" href="#${E(t.first_slide)}">另页看首次出现处 · ${E(t.first_slide)} ↗</a>`));
}
function brief(l){
  const v=l.v,words=endWords[l.p.id]||proofWords[l.p.id]||routeWords[l.p.id]||readingWords[l.p.id]||({D00:['文本行','图像分类'],D01:['边界框','置信度'],D02:['序列预测','图像分割'],D03:['版面分析','文本检测'],D04:['基线','手写文本识别']})[l.p.id];
  const t=words.includes(v.short)&&terms.find(x=>x.term===v.short);
  return `<aside class="folio-terms">${row(list(words.map(s=>[s,s]),'short',v.short)+(t?btn('word',t.term,'读完整词条')+btn('short',t.term,'收起'):''))}
    <p aria-live="polite">${E(t?t.fields.problem:'点词查简释 · 第六周候选，未经教师确认')}</p></aside>`;
}
function sourceSheet(l,r){
  const m=state.material?.image,v=l.v,isTitle=l.p.id==='D00';
  const s=isTitle?pub:sourceOf(m?.source.material_id),id=isTitle?pub.id:m?.source.material_id;
  const pages=isTitle?pub.page_systems:m?.source.page_systems;
  const key=isTitle?pub.sha256:m?.sha256;
  const fields=[isTitle?pub.identity:m?.source.identity||'未选原页',
    Object.entries(pages||{}).map(([a,b])=>a+' '+b).join(' · '),
    '页影 SHA-256 '+(key||'—'),s?.license,
    ...(r?[`${r.engine.name} · ${mode(r)} · ${r.engine.date}`,r.engine.version,r.engine.runtime?.preprocessing?.implementation]:[]),
    ...(id===pub.id?['第五周另用上海書店 1988 年影印本，PDF 序 78。书口「六十三」的页码层次待核。两本的框、行号和错字须分别核读。']:[])];
  const blocks=fields.filter(Boolean).flatMap(s=>chunks(s,105));
  return pane('原页与记录',readParts(v,'sourcePart',blocks)+row(
    (s?.public&&s.sha256===key?`<a href="assets/materials/${E(s.file)}" target="_blank" rel="noopener">整页原图 ↗</a>`:'')+
    (s?.public&&s.url?.startsWith('https://')?`<a href="${E(s.url)}" target="_blank" rel="noopener noreferrer">馆藏与来源 ↗</a>`:'')+
    btn('back','','返回原处')));
}
function resources(l,r){
  const v=l.v,m=state.material?.image;
  const opts=S.materialSources().filter(s=>!s.id.startsWith('figure')).map(s=>[s.id,s.identity||s.id]);
  const choice=v.pendingMaterial||m?.source.material_id||'shide_public';
  const tab=v.resourceTab||'换页';
  const header=row(list(['换页','回装','现场','核对'].map(x=>[x,x]),'resourceTab',tab)+btn('back','','返回'));
  let body;
  if(tab==='换页')body=`${sel('material',opts,choice,'材料')}${note(opts.find(([id])=>id===choice)?.[1]||'尚未选择')}
    ${row(btn('load',choice,'载入所选页')+btn('load','shide_public','公开《史德》')+btn('importer','','导入材料包'))}
    ${note('只有同一张图的记录可以回装。缺页时保留原选择。')}`;
  if(tab==='回装')body=`<label>选入同图记录 · JSON 或 XML<input type="file" data-op="import" accept=".json,.xml"></label>
    ${row(btn('export','','导出当前识读',false,r?'':'disabled')+btn('importer','','导入页影与材料包'))}
    ${note('可用统一 JSON、dots 日志、NDL 或 PAGE XML。XML 的原页由导入者核实。')}`;
  if(tab==='现场')body=`${row(sel('liveEngine',[[ndl,'NDLOCR-Lite'],[pp,'PP-OCRv6']],v.liveEngine||pp,'引擎')+sel('liveMode',[['full','检测与识读'],['detect','只检测']],v.liveMode||'full','运行范围'))}
    ${row(btn('run','','在浏览器运行',false,!m||l.busy?'disabled':'')+'<a target="_blank" rel="noopener" href="preflight.html">课前检查 ↗</a>')}
    ${note('使用已校验的本机缓存。无缓存可返回查看课前回放。取消会放弃新结果，已开始的运算可能继续。')}`;
  if(tab==='核对'){
    const c=l.comparison?.r===r?l.comparison.result:null;
    body=btn('compare','','与课前回放逐行比较',false,r?'':'disabled')+(c?.comparable?
      readParts(v,'comparePart',c.rows.flatMap(x=>chunks(`回放 ${x.saved_id||'—'} · ${x.saved??'无'}\n所选 ${x.live_id||'—'} · ${x.live??'无'}`,100)),`差异 ${c.changed} 处 · 框重叠 IoU ≥ 0.5`):note(c?.reason||'只比较同一页影、同模型、同范围的文字行。'));
  }
  return pane('材料与记录',header+note('当前页 · '+(m?.source.identity||'未载入'))+body);
}
function pageImage(l,r,x,regs,overlay=''){
  const {image:im,dataUrl}=state.material;
  const key='scan-'+im.sha256;
  const boxes=regs.slice().sort((a,b)=>area(b)-area(a)).map(y=>{
    const box=regionBBox(y);
    if(!box)return '';
    const [a,b,w,h]=box;
    return `<rect x="${a}" y="${b}" width="${w}" height="${h}" data-pick="${E(y.id)}" class="${y===x?'chosen':''}"/>`;
  }).join('');
  const layers=`<img src="${E(dataUrl)}" draggable="false" alt="识读原页"><svg class="folio-boxes" viewBox="0 0 ${im.width} ${im.height}">${boxes}${overlay}</svg>`;
  return viewer(key,{w:im.width,h:im.height,layers})+note('点框选取 · '+(im.sha256===pub.sha256?'《史德》1926 · 印 141 ／ PDF 序 161':im.source.identity));
}
function area(x){const a=regionBBox(x);return a?a[2]*a[3]:0;}
const catalog=DATA.categories.ndlCatalog.categories;
const chinese=catalog.map(c=>DATA.pages[0].ui_round2_copy['r'+String(48+c.id).padStart(4,'0')]);
const dots=DATA.pages[3].ui_round2.dots_zh;
function info(x,r){
  const c=r.engine.name===ndl&&catalog.find(c=>c.name===x.class||c.org_name===x.class);
  return c?`${c.id} · ${c.name} ／ ${c.org_name} · ${chinese[c.id]}`:
    r.engine.name===pp?'PP 只检测文字，不分版面类别':x.class+' · '+(dots[x.class]||x.class_norm||'未标注');
}
function nav(regs,x,st){
  const i=regs.indexOf(x);
  return row(btn('pick',regs[i-1]?.id,'上一框',false,i===0?'disabled':'')+
    sel('pick',regs.map((y,j)=>[y.id,`${j+1}/${regs.length} · ${st.marks?.includes(y.id)?'✓ ':''}${y.id} ${(y.text??y.class).slice(0,5)}`]),x.id,'选择区域')+
    btn('pick',regs[i+1]?.id,'下一框',false,i===regs.length-1?'disabled':''));
}
function finding(l,r,x,st){
  const mine=st.marks||[];
  const buttons=row(btn('mark',x.id,mine.includes(x.id)?'撤销标记':'标记差异',mine.includes(x.id))+
    btn('marks','','已标 '+mine.length,false,mine.length?'':'disabled')+btn('reveal','','四类问题',st.reveal));
  if(!st.reveal)return buttons+note('先核对字形，再看标点和框的位置。只标出需要复查的行。');
  const g=st.group||0;
  const local=r.image.source.material_id==='shide'&&r.engine.version.includes('V-08');
  const trusted=r.default_replay==='shide-1926-ndl-default-record.json.gz'&&!r.replayed_at&&r.image.sha256===pub.sha256;
  const data=local?LOCAL_ISSUES:PUBLIC_ISSUES;
  const controls=sel('group',data.map((z,i)=>[i,z.title.split('：')[0]]),g,'问题类别');
  if(!local&&!trusted)return buttons+row(controls)+note('按该类检查所选行。具体例子只对应公开本 NDL 课前回放，不能套用到这份记录。');
  const items=data[g].items,idx=Math.min(st.issue||0,Math.max(0,items.length-1)),item=items[idx];
  const jumps=items.length?sel('issue',items.map((_,i)=>[i,'例 '+(i+1)]),idx,'定位实例'):'';
  return buttons+row(controls+jumps+(trusted?btn('locate','','定位'):''))+
    note((local?'旧本目验待核 · ':'目验候选 · ')+(item?.[0]==='rubi'?'行旁窄条被判为振假名，查原页。':item?.[1]||data[g].why));
}
function reading(r,x,st,rotate=false){
  const box=regionBBox(x),v=state.material;
  const text=Array.from(x.text??'');
  const {crop:b,vertical,count,i,offset}=cutPart(box,text.length,st.segment);
  const turned=rotate&&vertical;
  return `<div class="folio-duet ${vertical&&!turned?'upright':''}">${showCrop(v.dataUrl,v.image,b,turned)}
    <strong>${E(x.text==null?'仅有框':text.slice(offset,offset+6).join('')||'空行')}</strong></div>`+
    (count>1?row(btn('segment',(i+count-1)%count,'前段')+`${text.length?'估切，非逐字对齐':'框内分段'} ${i+1}/${count}`+btn('segment',(i+1)%count,'后段')):'');
}
function categoryTable(v){
  const wide=v.catalogEngine!=='dots',rows=wide?catalog.map(c=>[c.id,c.name,c.org_name,chinese[c.id],normalizeClass(c.name)]):
    DATA.categories.dots.map(c=>['',c,'',dots[c],normalizeClass(c)]);
  const group=windowed(rows,v.classPage,4);
  return pane('模型可以标出哪些区域？',
    row(list([['ndl','NDL · 17 类'],['dots','dots.ocr · 11 类']],'catalogEngine',wide?'ndl':'dots')+btn('back','','返回'))+
    `<div class="folio-catalog">${group.items.map(([i,k,raw,zh,n])=>`<p><b>${i} ${E(k)}</b> ${E(raw)}<br>${E(zh)}　·　归并为 ${E(n||'未归类')}</p>`).join('')}</div>`+
    ranges('classPage',group.at,group.pages,'一组')+note(wide?'NDL d001dad · ndl.yaml 与 ndl_parser.py。割注是引擎原名，不能据此断定它能处理所有双行小注。':'dots.ocr · README 的 Layout Categories。中文名称为本课译名。'));
}
function vision(l,r,x,st){
  const v=l.v,tab=v.task||'归类';
  const menu=row(list(['归类','分类','定位','检测','分割'].map(s=>[s,s]),'task',tab));
  if(tab==='归类'){
    const i=v.case||0,[name,target,why]=cases[i],guess=state.through.draft.tasks[i];
    return menu+sel('case',cases.map(([s],j)=>[j,(j+1)+' · '+s]),i,'五种情况')+
      '<h3>先查哪一步？</h3>'+row(list(['分类','定位','检测','分割','其他'].map(s=>[s,s]),'guess',guess))+
      (guess?note((guess===target?'可先查':'你选了'+guess+'。再查')+target+'。'+why)+
      (i<4?btn('example',i,'看实例 · '+target):note('见 1.3 阅读顺序')):note('先选一项，归不进去的选“其他”。'));
  }
  if(tab==='分类'){
    const ps=decodedPositions(x.recognition_trace),j=st.pos??Math.max(0,ps.findIndex(z=>z.id&&z.text?.trim()&&z.text!=='<blank>'));
    const pos=ps[j],variant=variantPosition(x.recognition_trace);
    if(!pos?.candidates)return menu+note('这份记录没有逐位候选。选有文字的行，或换用完整识读记录。');
    return menu+row(sel('pos',ps.map((p,i)=>[i,'位置 '+i+' · '+p.text]),j,'逐位候选')+btn('pos',variant,'找德／徳',false,variant<0?'disabled':''))+
      `<div class="folio-probs">${pos.candidates.slice(0,5).map(c=>`<p><b>${E(c.text||'空')}</b><meter min="0" max="1" value="${Number(c.prob)}"></meter>${frac(c.prob)}</p>`).join('')}</div>`+
      note((pos.probes?`德 ${frac(pos.probes.德)} · 徳 ${frac(pos.probes.徳)} ／ `:'')+(r.engine.name===ndl?'PARSeq · 本课由 logits 计算':'CTC · 含空白位置')+'，数值取三位小数。');
  }
  if(tab==='定位'||tab==='检测'){
    const b=regionBBox(x);
    return menu+(tab==='定位'?reading(r,x,st):`<h3>全页 ${r.regions.length} 个区域</h3><p>${E(info(x,r))}</p>`)+
      note(b?'左上角与宽高（像素） · '+b.map(n=>Math.round(n*10)/10).join('，'):'无坐标')+note('检测分数 '+frac(x.det_score)+' · '+(x.det_score_source||'未登记')+'。不能据此判断文字对错。');
  }
  const prob=r.raw?.probability;
  if(!prob?.data?.length||r.engine.name!==pp)return menu+note('所选记录不含 PP 文字概率图。换到同页的 PP 记录再调阈值。');
  if(!Number.isSafeInteger(prob.width)||!Number.isSafeInteger(prob.height)||prob.width<=0||prob.height<=0||
    prob.width*prob.height!==prob.data.length||prob.data.length>16000000)return menu+note('概率图尺寸与像素不符，请切回课前回放。');
  return menu+`<div class="folio-maps"><canvas aria-label="文字概率"></canvas><canvas aria-label="高于阈值的像素"></canvas></div>`+
    note('左为文字概率，右为超过阈值的像素。原检测框不重算。')+
    row(`<label>阈值 <input data-op="cut" type="range" min="0" max="1" step=".01" value="${v.cut??.3}"></label><output data-count></output>`)+note('PP-OCRv6 · DB 检测 · '+prob.width+' × '+prob.height);
}
function maps(l,r){
  const [base,mask]=l.querySelectorAll('.folio-maps canvas');
  if(!mask)return;
  const {data,width,height}=r.raw.probability;
  for(const c of [base,mask]){c.width=width;c.height=height;}
  const bytes=new Uint8ClampedArray(data.length*4);
  for(let i=0;i<data.length;i++){bytes.fill(Math.round(255*data[i]),4*i,4*i+3);bytes[4*i+3]=255;}
  base.getContext('2d').putImageData(new ImageData(bytes,width,height),0,0);
  const input=l.querySelector('[data-op=cut]');
  input.oninput=()=>{
    const cut=Number(input.value),{buffer,count}=threshold(data,cut);
    mask.getContext('2d').putImageData(new ImageData(buffer,width,height),0,0);
    l.querySelector('[data-count]').textContent=`${cut.toFixed(2)} → ${count} / ${data.length}`;
    l.v.cut=cut;l.persist();
  };
  input.oninput();
}
function scan(l,r){
  const id=l.p.id,v=l.v;
  if(!r)return pane('当前页没有识读记录',note('选取同图记录，或载入公开《史德》。')+btn('resources','','材料与记录'));
  const st=scope(v,r);
  let regs=r.regions.slice();
  if(id==='D01')regs.sort((a,b)=>(a.order??Infinity)-(b.order??Infinity));
  if(st.filter)regs=regs.filter(x=>x.class===st.filter);
  if(st.vertical)regs.sort((a,b)=>(regionBBox(b)?.[0]||0)-(regionBBox(a)?.[0]||0));
  const x=regs.find(y=>y.id===st.id)||regs.find(y=>y.text!=null)||regs[0];
  if(!x)return pane('没有匹配的区域',btn('filter','','全部类别')+btn('resources','','材料与记录'));
  st.id=x.id;
  const controls=nav(regs,x,st);
  const details=note(info(x,r)+' · 检测 '+frac(x.det_score));
  let body;
  if(id==='D01')body=reading(r,x,st)+details+finding(l,r,x,st);
  if(id==='D02')body=vision(l,r,x,st);
  if(id==='D03'){
    const box=regionBBox(x);
    body=reading(r,x,st,st.turn)+details+
      note((box?'原图 x, y, 宽, 高 · '+box.map(Math.round).join(' / '):'无坐标')+' · '+(x.det_score_source||'未提供分数来源'))+
      row(btn('turn','',st.turn?'恢复竖排':'转向显示',st.turn,!box||box[3]<box[2]?'disabled':'')+btn('catalog','','全部类别')+btn('raw','','查原字段'));
  }
  const filters=Array.from(new Set(r.regions.map(y=>y.class))).map(z=>[z,z]);
  return spread(pageImage(l,r,x,regs),controls+body+
   (id==='D03'||id==='D02'&&v.task==='检测'?row(sel('filter',[['','显示全部框'],...filters],st.filter||'','按类别筛选')+
    btn('vertical','',st.vertical?'恢复原序':'按右起查看',st.vertical)):''));
}
const steps=['标注','热图','基线','外框','读序'];
function traceFor(l){return l.d04?.traces?.[l.v.d04Mat]||Object.values(l.d04?.traces||{})[0];}
const limits=['0.1','0.17','0.3'];
function manuscript(l){
  const v=l.v,t=traceFor(l),i=v.krakenStep??2,thr=v.d04Thr||'0.17';
  if(!l.d04)loadTraces(l);
  if(!t)return pane('Kraken 课前追踪',l.d04?.error?note(l.d04.error)+btn('traceRetry','','重试'):note('正在读入三组公开记录…'));
  const W=t.image.width,H=t.image.height,n=t.thresholds[thr].lines.length;
  const layers=`<img src="assets/materials/${E(t.image.file)}" alt="${E(t.image.label)}" draggable="false">
    <canvas class="d04-heat" hidden width="${t.heat_size[0]}" height="${t.heat_size[1]}"></canvas>
    <svg class="d04-svg" viewBox="0 0 ${W} ${H}" aria-label="${steps[i]}"></svg>`;
  const cap=t.id==='tamagaki-rot'?'京都府立京都学・歴彩館 東寺百合文書WEB から · 局部转向叠图 · CC BY 2.1 日本':'BnF · P.2510《論語》鄭玄注卷末局部 · 叠图';
  const modes=sel('d04Mat',l.d04.index.materials.map(m=>[m.id,m.label]),t.id,'写本与转向');
  const labels=['用回放的基线加粗成带，绿点和紫点标两端。这是标注示意，训练时须由人先画线。',
    '热图越亮，网络响应越强。换通道看起点、终点与基线。','红线是程序描出的基线。换个阈值，留意夹注是合在一起，还是分成了几段。',
    '红线标基线，蓝框围出识读范围。逐条查看是否包进了邻行的笔画。','沿编号查先后，找一处正文与夹注交错的地方。程序排出的顺序还须核对。'];
  if(t.id==='tamagaki-rot'){
    labels[2]='对照不同阈值，看看书信中哪些笔画还能连成行。';
    labels[4]='沿编号查先后。对照书信原件，看看相邻两行的次序是否合理。';
  }
  if(n===1&&i>=2)labels[i]='本档只检出一条线。调低阈值，看看哪些行重新出现，再查读序。';
  const controls=i===1?row(sel('d04Ch',t.channels.map(c=>[c.index,c.label]),v.d04Ch??t.default_channel,'热图通道')+
    `<input data-alpha aria-label="热图浓度" type="range" min="0" max="100" value="${v.d04Alpha??75}"><output data-score>指向图上查分数</output>`):
    row(limits.map(k=>btn('d04Thr',k,`${k} · ${t.thresholds[k].lines.length} 条`,thr===k)).join(''));
  return spread(viewer('d04-'+t.id,{w:W,h:H,layers})+note(cap),row(modes+btn('guide','','原理与出处'))+
    row(list(steps.map((s,j)=>[j,s]),'krakenStep',i))+`<h3>${STAGES[i].name} ${i===1?'':`· ${n} 条`}</h3>`+controls+
    (i===3?row(`<input data-poly type="range" aria-label="外框条数" min="1" max="${n}" value="${Math.min(n,v.d04Count??n)}"><output data-poly-out>前 ${Math.min(n,v.d04Count??n)} 条</output>`):'')+
    note(labels[i]),'folio-ms');
}
function guide(l){
  const v=l.v,t=traceFor(l),i=v.krakenStep??2,u=l.p.ui_round2,g=u.stages[i],s=STAGES[i];
  if(!t)return pane('等待追踪',btn('back','','返回'));
  const id=t.id==='tamagaki-rot'?'tamagaki':'dunhuang_p2510';
  const parts={
    '看图':[s.plain,s.history,s.see],
    '原理':[g.principle,g.source,u.paper],
    '数据':[g.data,t.note,`${t.image.width} × ${t.image.height} → ${t.channels.length} 通道，热图 ${t.heat_net_size.join(' × ')}`,JSON.stringify(t.run.timings_ms)],
    '网络':[u.spec,...u.layers.map(x=>x.join(' · '))],
    '运行':[t.image.label,t.image.rights+' · 局部叠图 · '+t.direction_label,`Kraken ${t.revision.slice(0,7)} · blla.mlmodel · DOI ${t.model.doi} · ${t.run.date} CPU ${(t.run.elapsed_ms/1000).toFixed(1)} 秒`,
      '以下命令供另行复现，路径、模型和指纹须按本机替换。演示回放取自 export-d04.py。',...u.commands.split('\n')]
  };
  const tab=v.guideTab||'看图';
  return pane('Kraken · '+s.name,row(list(Object.keys(parts).map(k=>[k,k]),'guideTab',tab))+
    readParts(v,'guidePart',parts[tab].filter(Boolean).flatMap(x=>chunks(x,114)))+
    row(btn('back','','返回写本')+`<a target="_blank" rel="noopener noreferrer" href="${E(sourceOf(id).url)}">来源 ↗</a>
    <a target="_blank" rel="noopener" href="assets/materials/${E(t.image.file)}">原图 ↗</a><a target="_blank" rel="noopener" href="assets/materials/figure-1.png">流程图 ↗</a>`));
}
function paint(l){
  const v=l.v,t=traceFor(l),svg=l.querySelector('.d04-svg'),canvas=l.querySelector('.d04-heat');
  if(!svg||!t)return;
  const view=hydrateViewer(l,'d04-'+t.id),i=v.krakenStep??2;
  drawSvg(l,svg,t,i);
  const status=l.querySelector('[data-score]');
  drawHeat(l,canvas,t,i,status,view).catch(()=>{if(status)status.textContent='热图未载入，请换通道重试';});
  const alpha=l.querySelector('[data-alpha]'),poly=l.querySelector('[data-poly]');
  if(alpha)alpha.oninput=()=>{v.d04Alpha=+alpha.value;canvas.style.opacity=v.d04Alpha/100;l.persist();};
  if(poly)poly.oninput=()=>{v.d04Count=+poly.value;drawSvg(l,svg,t,i);l.querySelector('[data-poly-out]').textContent='前 '+v.d04Count+' 条';l.persist();};
}
const opKey=b=>b?.dataset?.op?{op:b.dataset.op,val:b.dataset.val,
  label:b.tagName==='BUTTON'?b.textContent:undefined}:null;
function jump(l,target){
  if(!target)return;
  if(target==='top'){l.closest('deck-container').querySelector('[data-entry=concepts]').focus();return;}
  const all=[...l.querySelectorAll('[data-op]')];
  // 翻框或翻段以后，按钮指向的值随之改变，方向不变。末尾不把回车转给反向按钮。
  if((isEnd(l)||isRoute(l)||isProof(l))&&target.label){
    const button=all.find(b=>b.tagName==='BUTTON'&&b.dataset.op===target.op&&b.textContent===target.label);
    if(button){
      const dest=button.disabled?button.parentElement:button;
      if(button.disabled)dest.tabIndex=-1;
      dest.focus({preventScroll:true});return;
    }
  }
  (all.find(b=>b.dataset.op===target.op&&b.dataset.val===target.val&&!b.disabled)||
    all.find(b=>b.dataset.op===target.op&&!b.disabled)||l.querySelector('[data-op=back],button:not(:disabled),select'))?.focus({preventScroll:true});
}
function setLine(st,x){st.id=x;st.segment=0;delete st.pos;}
function issue(l,r,st){
  if(!st.reveal)return;
  if(r.default_replay==='shide-1926-ndl-default-record.json.gz'&&!r.replayed_at&&r.image.sha256===pub.sha256){
    const id=PUBLIC_ISSUES[st.group||0].items[st.issue||0]?.[0];
    const target=r.regions.find(x=>id==='rubi'?x.class==='block_rubi':x.id===id);
    if(target)setLine(st,target.id);
  }
}
function panel(l,name,key){
  const v=l.v;
  openPanel(v,name,key);
  l.nextFocus={op:name==='word'?'term':'back'};
}
async function operation(l,k,val,key,file){
  const v=l.v,r=record(l),st=r?scope(v,r):{};
  if(k==='cancel'){l.job?.abort();l.status='正在放弃本次输出，旧记录保留。';l.render();return;}
  if(l.busy)return;
  l.nextFocus=key;
  if(k==='word')l.beforeWord=l.status;
  l.status='';
  if(isEnd(l)&&await endOp(l,r,st,k,val,file)){l.persist();l.render();return;}
  if(isProof(l)&&await proofOp(l,r,st,k,val,file)){l.persist();l.render();return;}
  if(isRoute(l)&&await routeOp(l,r,st,k,val,file)){l.persist();l.render();return;}
  if(isReading(l)&&await readingOp(l,r,st,k,val,file)){l.persist();l.render();return;}
  if(['word','origin','resources','guide','catalog','raw'].includes(k)){
    if(k==='word')v.term=val||v.short||l.p.concepts[0]||'文本行';
    panel(l,k,key);
  }else if(k==='back'){
    if(v.panel==='word'){l.status=l.beforeWord||'';delete l.beforeWord;}
    l.nextFocus=closePanel(v,val==='first');
  }else if(k==='retry')return l.activate();
  else if(k==='traceRetry'){delete l.d04;}
  else if(k==='material')v.pendingMaterial=val;
  else if(k==='load'||k==='run'||k==='import'||k==='compare'){
    l.job=new AbortController();
    const signal=l.job.signal;
    await l.guarded(async()=>{
      if(k==='load'){
        const old=state.material;
        try{
          await S.selectMaterial(val);
          await defaults(l);
          v.material=val;v['chosenMaterial_'+S.materialMode()]=val;
          v.pendingMaterial=val;l.status='已载入所选页。';
        }catch(e){state.material=old;await save();throw e;}
      }
      if(k==='compare'){
        const result=compareReplay(r,await S.loadDefaultRecord(r.engine.name));
        l.comparison={r,result};v.comparePart=0;l.status='';
      }
      if(k==='run'||k==='import'){
        if(k==='run')await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
        if(signal.aborted)throw Error('已取消保存，本次输出已放弃');
        const output=k==='run'?await S.runEngine(v.liveEngine||pp,msg=>{
          const z=l.querySelector('[role=status]');if(z&&!signal.aborted)z.textContent=msg;
        },{pageId:l.p.id,detectOnly:v.liveMode==='detect',signal}):await S.importRecord(file);
        if(output.engine.params?.experiment)throw Error('这是实验行记录，请在对应实验页核读。原选择保留。');
        pick(v,output);if(l.p.id==='D12')v.responseKey=pageKey(output);l.status=k==='run'?'已完成本机运行。':'已回装同图记录。';
      }
      l.persist();
    });
    l.job=null;
  }else if(k==='export')download('识读记录.json',JSON.stringify(r),'application/json');
  else if(k==='importer')S.openImporter();
  else if(k==='record'&&val!=='')pick(v,same()[+val]);
  else if(k==='pick'){setLine(st,val);st.reveal=false;}
  else if(k==='filter'){st.filter=val;setLine(st,null);}
  else if(k==='mark')st.marks=marked(st.marks||[],val);
  else if(k==='marks'){
    st.reveal=false;const a=st.marks||[];if(a.length)setLine(st,a[(a.indexOf(st.id)+1)%a.length]);
  }else if(k==='segment'||k==='pos')st[k]=+val;
  else if(['reveal','group','issue','locate'].includes(k)){
    if(k==='reveal')st.reveal=!st.reveal;
    if(k==='group'){st.group=+val;st.issue=0;}
    if(k==='issue')st.issue=+val;
    issue(l,r,st);
  }else if(k==='vertical'||k==='turn')st[k]=!st[k];
  else if(k==='short')v.short=v.short===val?'':val;
  else if(k==='guess'){state.through.draft.tasks[v.case||0]=val;await save();}
  else if(k==='example'){
    const i=+val,ref=same().find(y=>y.default_replay&&!y.replayed_at&&y.engine.name===(i<2?ndl:pp));
    const x=example(ref,i);
    if(x){
      pick(v,ref);const z=scope(v,ref);z.filter='';setLine(z,x.id);
      if(!i)z.pos=Math.max(0,decodedPositions(x.recognition_trace).findIndex(p=>p.text==='オ'));
    }else l.status='本页无对应课前实例，以下仅查当前行。';
    v.task=cases[i][1];l.nextFocus={op:'task',val:v.task};
  }else{
    if(k==='term')v.wordPart=0;
    if(k==='guideTab')v.guidePart=0;
    if(k==='catalogEngine')v.classPage=0;
    if(k==='d04Mat'){delete v.d04Count;delete v.d04Ch;}
    if(k==='d04Thr')delete v.d04Count;
    v[k]=['case','krakenStep','d04Ch'].includes(k)||/Part$|Page$/.test(k)?+val:val;
  }
  l.persist();l.render();
}
function connect(l){
  if(l.folioEvents)return;
  l.folioEvents=true;
  const act=(k,val,key,file)=>operation(l,k,val,key,file).catch(e=>{l.status=e.message;l.render();});
  l.addEventListener('click',e=>{
    const b=e.target.closest('button[data-op]'),rect=e.target.closest('[data-pick]');
    if(b)act(b.dataset.op,b.dataset.val,opKey(b));
    if(rect)act('pick',rect.dataset.pick,{op:'pick'});
  });
  l.addEventListener('change',e=>{
    const b=e.target;
    if(b.dataset.op&&b.type!=='range')act(b.dataset.op,b.value,opKey(b),b.multiple?b.files:b.files?.[0]);
  });
  const deck=l.closest('deck-container');
  deck.addEventListener('click',e=>{
    if(l.p.id==='D25'||!current(l)||!e.target.closest('[data-entry=concepts]'))return;
    e.stopPropagation();act(l.v.panel==='word'?'back':'word','','top');
  },true);
  window.addEventListener('keydown',e=>{
    if(!current(l)||e.isComposing||document.querySelector('dialog[open],.overview,.model-overlay'))return;
    if(e.key==='Escape'&&l.p.id==='D25'){e.stopImmediatePropagation();e.preventDefault();deck.toggleEntry('concepts','D25');return;}
    if(e.key==='Escape'&&l.v.panel){e.stopImmediatePropagation();e.preventDefault();act('back');}
    else if(l.v.panel&&['ArrowRight','ArrowLeft','Home','End','PageUp','PageDown'].includes(e.key))e.stopImmediatePropagation();
  },true);
  window.addEventListener('week06-material-imported',()=>{if(current(l)){delete l.v.pendingMaterial;l.persist();l.render();}});
  window.addEventListener('resize',()=>{
    if(!current(l))return;
    delete l.v.viewers;l.persist();l.render();
  });
}
function body(l,r){
  const v=l.v;
  if(v.panel==='word')return dictionary(l);
  if(v.panel==='origin')return sourceSheet(l,l.p.id==='D00'?l.titleRun:r);
  if(v.panel==='resources')return resources(l,r);
  if(v.panel==='catalog')return categoryTable(v);
  if(v.panel==='guide')return guide(l);
  if(v.panel==='raw'){
    const x=r?.regions.find(y=>y.id===scope(v,r).id);
    const lines=x?[info(x,r),'课件归类 · '+(x.class_norm||'未分类'),x.text??'仅定位，未识读',JSON.stringify(regionBBox(x)),JSON.stringify(x.raw_fragment??{class:x.class,score:x.det_score})]:['请重新选择区域'];
    return pane('选中区域 · '+(x?.id||''),readParts(v,'rawPart',lines.flatMap(s=>chunks(s,108)))+btn('back','','返回'));
  }
  if(isEnd(l))return endBody(l,r);
  if(isProof(l))return proofBody(l,r);
  if(isRoute(l))return routeBody(l,r);
  if(isReading(l))return readingBody(l,r);
  return l.p.id==='D00'?start(l):l.p.id==='D04'?manuscript(l):scan(l,r);
}
export function showOpening(l){
  connect(l);
  const id=l.p.id,v=l.v,r=record(l),a=document.activeElement;
  const focus=l.nextFocus||(l.contains(a)&&opKey(a));
  l.nextFocus=null;
  l.visionRecord=r;
  const records=same();
  const labels=records.map((t,i)=>[i,`${engineLabel(t)} · ${mode(t)} ${t.engine.params?.detectOnly?'只检测':''} #${i+1}`]).filter(([i])=>routeAvailable(l,records[i]));
  const locked=isEnd(l)&&r&&[state.through.stages[1]?.value.record,state.through.stages[2]?.value.record].includes(r);
  const bar=id==='D25'?note('六组概念 · 分段查阅'):id==='D23'?note('从第五周到第七周'):id==='D19'&&!v.panel?note('讲义 5.1 · 规范对读'):id==='D10'&&!v.panel?note('讲义 3.1 · 结构示意'):v.panel||id==='D00'||id==='D04'?'':row((labels.length&&!locked&&(!isProof(l)||v.proofTab==='选框'||v.panel==='resources')&&id!=='D15'&&id!=='D12'?sel('record',isEnd(l)?[['','同图记录'],...labels]:labels,isEnd(l)&&!records.includes(r)?'':same().indexOf(r),'同图记录'):'')+
    btn('origin','',isProof(l)?'页影出处':'出处')+btn('resources','','材料与记录'));
  const message=/未缓存|校验失败，请到/.test(l.status)?'模型未缓存或未通过校验。请到课前检查页准备，原记录保留。':l.status;
  l.innerHTML=`<div class="folio${isEnd(l)?' routes proof closing '+id:isReading(l)?' rd ' + id:isProof(l)?' routes proof ' + id:isRoute(l)?' routes ' + id:''}">
    <header><div><span>${id} / ${E(l.p.section)}${l.p.minutes?' · '+l.p.minutes+' 分钟':''}</span><h1>${E(l.p.title)}</h1></div>
    ${bar||(v.panel?'':note(id==='D04'?'Kraken · CPU 课前回放 ／ 标注示意':'原页与检索 · 课前回放'))}</header>
    <div class="folio-alert"><span role="status">${E(message)}</span>${l.busy&&l.job&&(v.resourceTab==='现场'||(isReading(l)||isRoute(l)||isProof(l))&&!v.panel)?btn('cancel','','取消保存'):''}</div>
    ${body(l,r)}${v.panel?'':id==='D25'?note('第六周候选，未经教师确认 · Esc 返回原页'):brief(l)}</div>`;
  const stage=l.querySelector('.v5-viewer-stage');
  if(stage){
    const key=stage.closest('[data-viewer]').dataset.viewer;
    const size=stage.clientWidth+'x'+stage.clientHeight;
    if(v.viewerSize!==size&&v.viewers)delete v.viewers[key];
    v.viewerSize=size;
  }
  if(!v.panel&&state.material&&r&&['D01','D02','D03'].includes(id)){
    hydrateViewer(l,'scan-'+state.material.image.sha256);maps(l,r);
  }
  if(!v.panel&&id==='D04')paint(l);
  if(stage&&(isEnd(l)||isReading(l)||isRoute(l)||isProof(l)))hydrateViewer(l,'scan-'+state.material.image.sha256);
  jump(l,focus);
  if(isReading(l)&&!v.panel)readingHydrate(l);
  if(isRoute(l)&&!v.panel)routeHydrate(l);
  if(isProof(l)&&!v.panel)proofHydrate(l);
  if(isEnd(l)&&!v.panel)endHydrate(l);
}

routeTools({row,btn,sel,list,spread,pageImage,note,showCrop,ranges,nav,scope,mode,readParts,pick});
readingTools({row,btn,sel,list,spread,pageImage,note,showCrop,ranges,frac,nav,scope,mode,readParts,pick});
proofTools({row,btn,sel,list,spread,pageImage,note,showCrop,ranges,mode,readParts,pick,scope});
endTools({row,btn,sel,list,spread,pageImage,note,showCrop,ranges,mode,readParts,terms,pick});
