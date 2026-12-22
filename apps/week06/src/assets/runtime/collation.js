// 第六周 · 从页影到校雠。候选，未经教师确认。
import {state,save,addRecord,get,ready} from './storage.js';
import * as S from './services.js';
import {chunks,windowed} from './opening-core.mjs';
import {validCrop,matchByBox,coversReference} from './routes-core.mjs';
import {routeOp} from './routes.js';
import {sharedAlignment,synchronize} from './import-panel.js';
import {makeRecord,regionBBox,iou} from '../modules/ocr/record.mjs';
import {cer,compareLines} from '../modules/ocr/cer.mjs';
import {mayEvaluate,referenceIssues,REFERENCE_TIERS} from '../modules/ocr/imports.mjs';
import {xycut} from '../modules/ocr/xycut.mjs';
import {canvasEffect} from '../modules/ocr/effects.mjs';
import {otsuThreshold} from '../modules/ocr/binarize.mjs';
import {cropPixels,rotated,runLine} from './vision-pages.js';
import {commitRule,variants,modelAngle,treatment,seriesKey,lastSeries,point,rectangle,readingOrder,missing,leaders,teachingPair,savedExcerpt,pairedRows,evaluate} from './collation-core.mjs';

const {esc:E,DATA,download,pageById}=window.Deck;
const pp='pp-ocrv6',ndl='ndlocr-lite',engines=[[pp,'PP-OCRv6'],[ndl,'NDL']];
const engine=v=>v.directionEngine||pp;
const im=()=>state.material?.image,sha=()=>im()?.sha256,draft=()=>state.through.draft;
const fixed=id=>DATA.fixed.checks.find(x=>x.id===id).expect;
const samples=()=>pageById('D18').ui_round2.samples;
const cats=()=>pageById('D15').ui_round2.categories;
const caption=()=>samples().find(x=>x.id===im().source.material_id)?.label||short(im().source.identity,20);
const short=(s,n=18)=>Array.from(String(s||'')).slice(0,n).join('');
const pct=x=>Number.isFinite(x)?(100*x).toFixed(2)+'%':'未定义';
const h=t=>'<h3>'+E(t)+'</h3>';
const big=t=>'<p class="folio-answer" aria-live="polite">'+E(t)+'</p>';
const link=(url,t)=>'<a href="'+E(url)+'" target="_blank" rel="noopener noreferrer">'+E(t)+' ↗</a>';
const file=(label,data)=>download(label+'.json',JSON.stringify(data,null,2),'application/json');
const off=x=>x?'disabled':'';
const tabs=(k,arr,t)=>row(list(arr.map(x=>typeof x==='string'?[x,x]:x),k,t));
const edit=(k,label,value='',multi=false,max=20000)=>{
  const a=' data-proof="'+k+'" maxlength="'+max+'" aria-label="'+label+'" placeholder="'+label+'"';
  return multi?'<textarea rows="2"'+a+'>'+E(value)+'</textarea>':'<input type="text"'+a+' value="'+E(value)+'">';
};
let row,btn,sel,list,spread,pageImage,note,ranges,mode,readParts,pick;
export function proofTools(ui){({row,btn,sel,list,spread,pageImage,note,ranges,mode,readParts,pick}=ui);}
export const proofWords={D16:['图像退化','二值化'],D17:['阅读顺序','交并比'],D18:['字符集','语言先验'],D19:['录文规范','参照转录'],D20:['字符错误率','Unicode 规范化']};
export const isProof=l=>!!proofWords[l.p.id];
const menu=(v,values)=>tabs('proofTab',values,v.proofTab||values[0]);
const sample=()=>samples().find(x=>x.id===im().source.material_id);
function crop(v){
  const own=v.boxes?.[sha()];
  const prior=sample(),registered=DATA.sources.find(s=>s.id===prior?.id);
  const b=own||(registered?.sha256===sha()?prior?.box:null);
  return b||[0,0,Math.min(64,im().width),Math.min(480,im().height)];
}
const key=l=>seriesKey(l.p.id,sha(),crop(l.v),l.v);
const latest=l=>lastSeries(S.currentRecords(),key(l),l.p.id==='D17'?3:2);
const reference=()=>state.imports?.reference?.image_sha256===sha()?state.imports.reference:null;
const records=()=>S.currentRecords().filter(r=>!r.engine.params?.experiment);
const refKey=l=>JSON.stringify([sha(),crop(l.v),reference()?.source,reference()?.lines,l.v.refLine]);
function refPanel(l){
  const v=l.v,ref=reference(),line=ref?.lines.find(x=>x.id===v.refLine);
  if(!ref)return note('没有同页参照。在“录入”载入参照，查清出处与规范后再比较。');
  if(!mayEvaluate(ref))return note('暂不报错率 · '+referenceIssues(ref).join('、')+'。请到“出处核对”补齐。');
  return sel('refLine',[['','选对应参照行'],...ref.lines.map((x,i)=>[x.id,(i+1)+' · '+short(x.text,16)])],v.refLine,'选择参照行')+
    (line?readParts(v,'refPart',chunks(line.text||'空行',42))+btn('confirmCrop','',v.confirmed===refKey(l)?'已确认同一行 · 撤销':'确认对应同一行',v.confirmed===refKey(l)):'');
}
function paper(figure,label){
  const src=DATA.sources.find(s=>s.id===figure);
  return '<img class="co-paper" src="assets/materials/'+E(src.file)+'" alt="'+label+'">'+note('Moins 等 · MEDUSA · CC BY 4.0')+row(link('assets/materials/'+src.file,'看原图'));
}
function cropPlate(l,r){
  const b=crop(l.v);
  return pageImage(l,r,null,[],'<rect x="'+b[0]+'" y="'+b[1]+'" width="'+b[2]+'" height="'+b[3]+'" style="stroke:#b3421f;fill:#ad451318;stroke-width:4"/>');
}
function boxEditor(l,r){
  const v=l.v,regs=(r?.regions||[]).filter(x=>regionBBox(x)&&x.kind!=='TEXTBLOCK');
  return h('划定同一行')+note('按原图像素填左、上、宽、高。当前框 '+crop(v).join(' / '))+
    (regs.length?sel('coPreset',[['','从同图记录选框'],...regs.map((x,i)=>[i,(i+1)+' · '+short(x.text||x.id,14)])],'','记录中的行框'):'')+
    edit('boxEdit','[左,上,宽,高]',v.boxEdit??JSON.stringify(crop(v)),false,80)+row(btn('coApply','','采用坐标')+btn('coDefault','','复原行框'))+
    (l.p.id==='D17'?'':refPanel(l));
}
function resultPanel(l){
  const v=l.v,rs=latest(l),id=l.p.id;
  if(!rs.length)return note('这组条件还没有完整结果。课前检查可准备本机缓存。');
  const n=Math.max(...rs.map(r=>chunks(r.regions[0].text,14).length),1),at=Math.min(v.outPage||0,n-1);
  const rows=rs.map(r=>{
    const ref=r.comparison_reference,t=r.regions[0].text;
    const label=r.engine.params.experiment;
    const score=ref&&mayEvaluate(ref)?' · CER '+pct(cer(ref.line.text,t).cer):'';
    return '<div><b>'+E(label)+'</b><span>'+E(chunks(t,14)[at]||(t?'本段无字':'空串'))+'</span><small>'+E(score)+'</small></div>';
  }).join('');
  return '<div class="co-output experiment-results">'+rows+'</div>'+(n>1?ranges('outPage',at,n,'一段'):'')+
    note((id==='D17'?'原样、手转、自动。':rs[0].comparison_reference?'按运行时确认的同一参照行计算。':'未确认同一行，不报错率。')+'本机实跑 · '+rs.map(r=>Math.round(r.engine.elapsed_ms)).join(' / ')+' ms')+
    row(btn('coExport','','保存本组')+btn('proofTab','输入','查实际输入'));
}
function inputs(l,nav){
  const v=l.v,rs=latest(l);
  if(!rs.length)return spread(cropPlate(l),nav+note('当前条件没有完整运行记录。'));
  const {at,items:[r]}=windowed(rs,v.inputPage,1),p=r.engine.params,ref=r.comparison_reference;
  const parts=[r.engine.name+' · '+r.engine.date,r.engine.version,'来源框 '+p.sourceBox.join(' / '),r.regions[0].text||'空串',
    ref&&'参照 '+ref.line.text,ref&&ref.source.citation,ref&&ref.source.conventions].filter(Boolean).flatMap(x=>chunks(x,48));
  return spread('<img class="co-paper" alt="本次送入识读器的图" src="'+E(r.raw.input_png)+'">'+note(caption()),nav+
    h(p.experiment)+ranges('inputPage',at,rs.length,'一图')+readParts(v,'infoPart',parts)+btn('proofTab',l.p.id==='D17'?'竖行':'试读','返回结果'));
}
function experiment(l){
  const v=l.v,id=l.p.id,b=crop(v),angle=modelAngle(engine(v));
  const text=id==='D16'?'在原行与同框处理图上分别识读。图像处理按行重新计算。':id==='D17'?
    (angle<0?'手动逆时针 90°。PP 高宽比达到 1.5 时自动逆转。':'手动顺时针 90°。另看引擎是否自动转向。'):'同一截取范围交给 NDL 与 PP。每次只显示最近一组。';
  return (id==='D17'?tabs('directionEngine',engines,engine(v)):'')+note(text)+
    row(btn('coRun','',id==='D16'?'PP 前后识读':id==='D17'?'三种方向试读':'两引擎试读',false,off(l.busy))+btn('proofTab','选框','选框与核对')+link('preflight.html','课前检查'))+
    note(caption()+' · '+b.join(' / '))+resultPanel(l);
}
function slider(k,label,value){
  return '<label class="co-slider">'+label+'<input data-slider="'+k+'" aria-label="'+label+'" type="range" min="0" max="100" value="'+Math.round(value*100)+'"><output>'+Math.round(value*100)+'%</output></label>';
}
function marks(){
  return (draft().damageMarks||[]).filter(m=>m.image_sha256===sha());
}
function drawBoard(l,regions=[],mark){
  const labels=regions.map((r,i)=>{
    const [x,y,w,t]=r.bbox;
    return '<rect data-region="'+E(r.id)+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+t+'" fill="'+(r.class==='正文'?'#00665933':'#c9502633')+'" stroke="'+(r.class==='正文'?'#006659':'#ab3819')+'" stroke-width="3" vector-effect="non-scaling-stroke"/><text x="'+x+'" y="'+(y+im().height*.05)+'" font-size="'+im().height*.05+'" stroke="white" stroke-width="2">'+(i+1)+'</text>';
  }).join('');
  const dot=mark?'<circle cx="'+mark.x+'" cy="'+mark.y+'" r="'+Math.max(im().width,im().height)/42+'" fill="none" stroke="#bd3c12" stroke-width="3" vector-effect="non-scaling-stroke"/>':'';
  return '<svg class="co-board" viewBox="0 0 '+im().width+' '+im().height+'" aria-label="原图标注区"><image href="'+E(state.material.dataUrl)+'" width="100%" height="100%"/>'+labels+dot+'</svg>'+note(caption()+' · '+im().width+' × '+im().height+' px');
}
function damage(l,r){
  const v=l.v,t=v.proofTab||'分屏',nav=menu(v,['分屏','标记','合成','选框','试读']);
  if(t==='输入')return inputs(l,nav);
  if(t==='选框')return spread(cropPlate(l,r),nav+boxEditor(l,r)+btn('proofTab','录入','录入参照'));
  if(t==='合成')return spread(paper('figure-8','MEDUSA 图 3'),nav+h('哪些干扰是后来加上的？')+
    note('从文字取样、渲染、墨迹和底纸，到扫描退化与文档效果。选一项，回原图看本课模拟。')+
    row(btn('coDemo','bleed','透墨')+btn('coDemo','noise','扫描噪点')+btn('coDemo','hole','纸面破损'))+note('本页只模拟单项变化，不复现论文训练。'));
  if(t==='标记'){
    const a=marks(),{at,items:[m]}=windowed(a,v.markPage,1);
    return spread(drawBoard(l,[],m),nav+h('原图上，哪一处需要保留？')+note('点原图或填像素坐标。重文、倒乙与删字符须回原件核读。')+
      row(edit('pointText','横坐标,纵坐标',v.pointText||'',false,28)+btn('coMark','','登记'))+
      (m?ranges('markPage',at,a.length,'一处')+row(sel('markKind',cats().map((c,i)=>[i,c.name]),m.kind,'干扰类别')+note('('+m.x+', '+m.y+')'))+
      edit('markMemo','说明',v.markMemo??m.note??'',false,140)+row(btn('coMemo','','保存说明')+btn('coRemove','','撤销此标记')+btn('coMarks','','导出同图标记')):note('本页尚无标记。')));
  }
  const {kind,amount}=treatment(v),options=l.p.ui_round2.effects;
  const preview=t==='试读',label=options.find(x=>x[0]===kind)[1];
  const plate='<div class="co-effect"><svg class="co-pixels" aria-label="处理前后分屏"></svg></div>'+
    note((preview?'原行 ／ 同框模拟':'左为原图 · 右为模拟')+' · '+label)+'<p class="folio-note" data-pixels>计算像素变化…</p>';
  return spread(plate,nav+(preview?experiment(l):
    h('什么消失了，什么是加上的？')+row(sel('effect',options,kind,'图像处理')+btn('load','dunhuang_p2011','看 P.2011'))+
    (kind==='otsu'?note('由整幅图的灰度分布求阈值。'):slider('effectAmount',kind==='threshold'?'阈值比例':kind==='jpeg'?'压缩质量':'处理强度',amount))+
    slider('split','分屏位置',v.split??.5)+row(btn('coBlink','',l.flash?'暂停交替':'交替查看',!!l.flash)+btn('coImage','','另存处理图'))+
    note(['hole','stain','bleed','stamp'].includes(kind)?'模拟纸面损伤或附加印记。标记只落在原图上。':'成像后的质量变化。看淡墨和朱笔是否还在，保留彩色原件。')));
}
const manual=()=>S.currentRecords().filter(r=>r.engine.name==='manual'&&r.regions.every(x=>x.bbox&&['正文','小注','注释'].includes(x.class))).at(-1)?.regions||[];
const order=v=>readingOrder(manual(),v.annotationOrder||'inline');
function direction(l,r){
  const v=l.v,t=v.proofTab||'竖行',nav=menu(v,['竖行','整页','框注','读序','研究']);
  const machine=records().filter(x=>x.engine.name===engine(v)&&!x.engine.params?.detectOnly).at(-1);
  const regions=machine?.regions.filter(x=>regionBBox(x)&&x.kind!=='TEXTBLOCK')||[];
  const ids=xycut(regions,'vertical-rtl').order;
  if(t==='输入')return inputs(l,nav);
  if(t==='选框')return spread(cropPlate(l,r),nav+boxEditor(l,r)+btn('proofTab','竖行','返回试读'));
  if(t==='研究'){
    const f=fixed('F13'),a=l.p.ui.evidence[0];
    return spread('<div class="co-bars">'+[['横排',f.horizontal_cer_pct],['竖排',f.vertical_cer_pct]].map(([k,n])=>'<p>'+k+'<meter min="0" max="20" value="'+n+'"></meter>'+n+'%</p>').join('')+'</div>'+note('GPT-4.1 · 合成日文单栏页 CER · 同一刻度 0–20%'),
      nav+h('相同内容，改变书写方向')+note(a.quote)+note(a.text)+note(a.source)+link(a.url,'论文'));
  }
  if(t==='竖行')return spread(cropPlate(l,r),nav+experiment(l));
  if(t==='整页'){
    const {at,items:[id]}=windowed(ids,v.machinePage,1),x=regions.find(y=>y.id===id);
    return spread(pageImage(l,machine,x,regions),nav+tabs('directionEngine',engines,engine(v))+
      row(btn('coPage','','整页检测并识读',false,off(l.busy))+link('preflight.html','课前检查'))+
      (x?'<div class="direction-reading">'+note(mode(machine)+' · 竖排 XY 顺序 '+(at+1)+' ／ 引擎 order '+(x.order??'未记'))+
        ranges('machinePage',at,ids.length,'一框')+readParts(v,'machinePart',chunks(x.text||'此框无录文',42))+'</div>':note('无同图整页结果。可在材料与记录中回装。')));
  }
  const regs=manual(),seq=order(v),body=regs.filter(x=>x.class==='正文');
  if(t==='框注'){
    const {at,items:[x]}=windowed(regs,v.boxPage,1);
    return spread(drawBoard(l,regs),nav+row(btn('load','dunhuang_p2510','看 P.2510')+sel('manualClass',[['正文','正文'],['小注','小注']],v.manualClass||'正文','新增框类别'))+
      note('在原图拖框，或填 [左,上,宽,高]。先框正文，再定小注跟在哪一框后。')+
      row(edit('manualBox','[左,上,宽,高]',v.manualBox||'',false,80)+btn('coBox','','增框'))+
      (x?ranges('boxPage',at,regs.length,'一框')+note(x.class+' · '+x.bbox.join(' / '))+
        (x.class!=='正文'&&body.length?sel('anchorBox',body.map(y=>[y.id,'跟在正文框 '+(regs.indexOf(y)+1)+' 后']),x.after||body.at(-1).id,'小注所附正文'):'')+
        edit('manualText','框内原文',v.manualText??x.text??'',false,300)+row(btn('coText','','保存录文')+btn('coDelete','','撤销此框')):note('当前页还没有人工框。')));
  }
  const {at,items:[x]}=windowed(seq,v.seqPage,1);
  const match=matchByBox(x,regions,regionBBox,iou);
  const stream=seq.slice(Math.max(0,at-1),Math.max(0,at-1)+3).map(y=>
    '<span class="'+(y.class==='正文'?'body':'small')+(y===x?' selected':'')+'">'+(seq.indexOf(y)+1)+' '+E(short(y.text||y.class,6))+'</span>').join(' ');
  return spread(drawBoard(l,seq),nav+tabs('annotationOrder',[['body','只读正文'],['inline','随文夹注'],['separate','注文另列']],v.annotationOrder||'inline')+
    (x?'<div class="co-flow">'+stream+'</div>'+note('绿为正文，红为小注。按框号读，小注从右到左。')+
      ranges('seqPage',at,seq.length,'一框')+readParts(v,'seqPart',chunks(x.text||'尚未录入框内文字',32))+
      note(match?'与 '+engine(v)+' 竖排第 '+(ids.indexOf(match.y.id)+1)+' 框重叠最大 · 交并比 '+match.score.toFixed(3)+' · '+short(match.y.text,12):'无重叠结果，请在“整页”核对引擎和页影。'):
      note('先在“框注”标出正文与小注，再按右注、左注的顺序试读。'))+
      row(btn('coOrder','','保存读序',false,off(!x))+btn('proofTab','框注','回到标注')));
}
function fonts(l,r){
  const v=l.v,t=v.proofTab||'试读',nav=menu(v,['试读','选框','字表','自查','研究']);
  if(t==='输入')return inputs(l,nav);
  if(t==='选框')return spread(cropPlate(l,r),nav+boxEditor(l,r)+btn('proofTab','录入','录入参照'));
  if(t==='自查'){
    const {top,tie}=leaders(draft()),i=Number(v.category||0),c=cats()[i],value=draft().interference[i]?draft().severity[i]:0;
    return spread('<div class="co-ranking">'+cats().map((x,j)=>'<p><span>'+(j+1)+' '+E(x.name)+'</span><meter min="0" max="3" value="'+(draft().interference[j]?draft().severity[j]:0)+'"></meter></p>').join('')+'</div>',
      nav+h('先检查哪两类？')+sel('category',cats().map((x,j)=>[j,(j+1)+' · '+x.name]),i,'八类干扰')+note(c.definition)+
      tabs('rtSeverity',[[0,'无'],[1,'轻'],[2,'中'],[3,'重']],value)+big(top.map(x=>cats()[x.i].name).join('、')||'选一类标轻重')+
      note(tie?'第二位有并列，暂按编号列出。请结合研究问题取舍。':'与 D15 共用同一清单。请说出准备怎样核对。')+btn('rtList','','导出清单'));
  }
  if(t==='研究'){
    const a=l.p.ui.evidence[Number(v.study||0)];
    return spread(cropPlate(l,r),nav+tabs('study',[[0,'早期印本'],[1,'自造符号']],v.study||0)+h('字形和语言习惯，各能帮到哪里？')+
      note(a.text)+note(a.source)+note('左图为本课材料，论文原图另查。')+link(a.url,'回到来源'));
  }
  if(t==='字表'){
    const text=v.coverage??'德徳盡姦說説斷断',sets=[['NDL',DATA.charset],['PP',DATA.ppCharset]];
    return spread('<div class="co-types">'+sets.map(([label,chars])=>{
      const gap=missing(text,chars);
      return h(label+' · '+[...chars].length+' 项')+big(!text?'等待输入':gap.length?'缺 '+gap.map(x=>x===' '?'空格':x).join(' '):'全部在表中');
    }).join('')+'</div>',nav+h('引擎有这些字可选吗？')+edit('coverage','输入待查字符',v.pendingCoverage??text,false,12)+row(btn('coCheck','','查两份字表')+btn('coRare','','换一组字'))+
      note('按 Unicode 码点查字。字在表内，也可能在识读时被换成常见字。')+note([...new Set(text)].map(x=>'U+'+x.codePointAt(0).toString(16).toUpperCase()).join(' ')));
  }
  const id=v.sampleId||sample()?.id||'shide_public';
  return spread(cropPlate(l,r),nav+row(sel('sampleId',samples().map(x=>[x.id,x.label]),id,'待载入的片段')+btn('load',id,'载入片段'))+
    (id==='folger_la2'?note('Folger 高清 1r 未随站提供。导入后另核行框。'): '')+experiment(l));
}
function conventions(l){
  const v=l.v,t=v.proofTab||'对读',nav=menu(v,['对读','出处','抽样','规范']);
  const x=DATA.transcriptionExamples.find(a=>a.id===v.language)||DATA.transcriptionExamples[0],i=Number(v.dimension||0);
  const choices=sel('language',DATA.transcriptionExamples.map(a=>[a.id,a.label]),x.id,'材料与规范');
  if(t==='抽样')return spread(paper('figure-7','MEDUSA 图 2'),nav+h('样本只挑清楚的页，会怎样？')+
    note('把夹注、损伤、异体和难辨手迹也选进去。对同一幅图预先规定写法。')+tabs('axis',l.p.ui.dimensions.map((s,j)=>[j,s]),v.axis||0)+
    big(['照录缩写还是展开？','合写还是分写？','保留 u/v、i/j 的原写法吗？','异体照录还是统一？'][v.axis||0])+note('MEDUSA 图 2 的四项选择。请在“规范”写下自己的决定。'));
  if(t==='规范'){
    const n=Number(v.ruleIndex||0);
    return spread('<div class="co-types">'+draft().conventions.map((s,j)=>h('第 '+(j+1)+' 条')+note(short(s,34)||'待写')).join('')+'</div>',
      nav+h('对自己的页影，先定三条规则')+tabs('ruleIndex',[[0,'第一条'],[1,'第二条'],[2,'第三条']],n)+
      edit('ruleText','录文规范',v.ruleDraft?.[n]??draft().conventions[n],true,120)+row(btn('coRule','','保存到贯穿草稿')+btn('coRules','','导出三条'))+
      note('左侧列已存开头。编辑框保留全文。请同时说明怎样处理疑字、行界和注文。'));
  }
  const path=cer(x.versions[0].text,x.versions[1].text).path;
  const both='<div class="co-versions">'+x.versions.map((a,j)=>'<section>'+h(a.name)+'<p>'+
    (path.length?path.map(y=>{const char=E(j?y.hypothesis:y.reference);return y.op==='C'?char:'<mark>'+(char||'∅')+'</mark>';}).join(''):'尚无参照')+'</p></section>').join('')+'</div>';
  const url=x.source.match(/https?:\/\/[^；\s]+/)?.[0];
  const source=[x.source.replace(url||'',''),x.status,x.id==='en'?'EMMO · CC BY-SA 4.0，花括号表示展开的字母。':''].filter(Boolean);
  return spread(both,nav+choices+note(x.tier)+(t==='出处'?readParts(v,'sourceExamplePart',source.flatMap(s=>chunks(s,66)))+
    row((url?link(url,'核对原文'):'')+(x.id==='zh'||x.id==='dh'?link('assets/materials/'+DATA.sources.find(a=>a.id===(x.id==='zh'?'shide_public':'dunhuang_p2510')).file,'核页影'):'')+
      (x.rights?link(x.rights.url,'使用条件'):''))
    :tabs('dimension',[[0,'缩写'],[1,'分词'],[2,'字形'],[3,'行款']],i)+big(x.dimensions[i])+
      note(path.length?'底色标两种写法的差异，∅ 表示无对应字。这里比较规范，不给机器打分。':'P.2510 只有规范提议。请勿用印本文字补出缺失的参照。')+
      (x.id==='en'?note('EMMO · Folger L.a.2，1r 第 6 行 · CC BY-SA 4.0'):x.id==='ja'?note(x.rights.attribution):'')));
}

export function ingest(l,r,nav){
  const v=l.v,ref=v.inputKind==='参照',o=ref?reference():state.imports?.reading;
  const choices=records().map((x,i)=>[i,x.engine.name+' · '+mode(x)+' #'+(i+1)]);
  return spread(pageImage(l,r,null,[]),nav+tabs('inputKind',['识读','参照'],v.inputKind||'识读')+
    (ref?row(sel('refTier',REFERENCE_TIERS.map(t=>[t.id,t.label]),v.refTier||'pending','参照来源层级')+
      edit('citation','出处、版本和位置',v.citation,false,180)):choices.length?row(sel('sessionIdx',choices,v.sessionIdx??0,'取同图识读')+btn('rtSession','','采用记录')):'')+
    edit(ref?'refText':'transcript',ref?'粘贴参照，逐行分开':'粘贴识读，逐行分开',ref?v.refText:v.transcript,true)+
    row(btn('rtPaste',ref?'reference':'reading','采用粘贴')+'<label class="rt-file">读入文件<input type="file" data-op="rtFile" accept=".txt,.json,.xml"></label>')+
    note((ref?'纯文本、TEI、JSON。':'文本、统一 JSON、NDL、PAGE、ALTO。')+(o&&(!o.record||o.record.image.sha256===sha())?'同页已载入 '+o.lines.length+' 行。':'尚无同页记录。'))+
    note('核实同一页再采用。更新会替换本周共享的对应输入并清空旧分类。')+
    row(btn('proofTab','出处核对','出处核对')+(l.p.id==='D22'?'':l.p.id==='D20'?btn('coSource','导入','查看导入对齐'):btn('proofTab','选框','核对原行'))));
}
const metaFields=[['citation','出处、版本与位置'],['conventions','录文规范'],['reviewer','核对人或录入者'],['reviewed_at','核对日期 YYYY-MM-DD']];
export function provenance(l,r,nav){
  const ref=reference(),v=l.v;
  const identity=JSON.stringify([sha(),ref?.source,ref?.lines]);
  if(v.editingReference!==identity){delete v.pendingSource;v.editingReference=identity;}
  if(!ref)return spread(cropPlate(l,r),nav+note('请先载入同图参照。')+btn('proofTab','录入','录入'));
  const src=ref.source,x=v.pendingSource||src;
  return spread(pageImage(l,r,null,[]),nav+h('这份参照能作评测吗？')+
    sel('metaTier',REFERENCE_TIERS.map(t=>[t.id,t.label]),x.tier,'已载入参照的层级')+
    metaFields.map(([k,text])=>edit('meta_'+k,text,x[k]||'',false,180)).join('')+
    row(btn('coVerified','',x.verified?'已对原图复核':'未对原图复核',x.verified)+btn('coMeta','','保存核对信息'))+
    note('当前已存 · '+(referenceIssues(ref).join('、')||'信息已齐，请另核对应行。')));
}
function inputsForCER(l){
  const v=l.v,kind=v.dataset||'F09';
  const ref=DATA.fixed.checks.find(x=>x.id==='F09').reference;
  if(kind==='导入'){
    const s=state.imports;
    if(!reference()||s?.reading?.record.image.sha256!==sha())return {error:'未取得同图的识读与参照。请在录入页分两次采用。'};
    const rows=sharedAlignment();
    if(!coversReference(rows,s.reference.lines))return {error:'参照行重复或缺失。请恢复原行序。',reset:true};
    return {rows,original:s.reference.lines,blocked:referenceIssues(s.reference),title:'同图导入 · '+short(s.reference.source.citation||'出处待核',18)};
  }
  if(kind==='旧录'){
    const record=records().findLast(x=>savedExcerpt(x));
    return record?{rows:pairedRows(ref,savedExcerpt(record)),title:'同图旧 NDL XML · ORDER 3–5 截到「近也」'}:
      {error:'须载入 1988 年本对应页及旧 NDL XML，且能定位完整的 115 字。不以构造输入代替。'};
  }
  if(kind==='练习')return {rows:pairedRows(v.tryRef??'斷其義\n說',v.tryHyp??'断其義\n説'),title:'自由练习 · 仅作演算'};
  return {rows:[teachingPair(ref)],title:'F09 · 教学构造，依讲义图 20 重现三处替换'};
}
const sources=v=>tabs('coSource',['F09','旧录','练习','导入'],v.dataset||'F09');
function grid(result,v){
  const focus=result.path.findIndex(a=>a.op!=='C');
  const {items,at,pages}=windowed(result.path,v.cellPage??Math.max(0,Math.floor(focus/7)),7);
  if(!items.length)return note('两边均为空。');
  return '<div class="co-grid"><section><b>位置</b><b>参照</b><b>识读</b><b>判别</b></section>'+items.map((a,j)=>
    '<section class="op'+a.op+'"><span>'+(at*7+j+1)+'</span><strong>'+E(a.reference||'∅')+'</strong><strong>'+E(a.hypothesis||'∅')+'</strong><span>'+a.op+'</span></section>').join('')+'</div>'+
    row(btn('cellPage',at-1,'上一组',false,off(at===0))+note((at+1)+' / '+pages)+btn('cellPage',at+1,'下一组',false,off(at+1>=pages))+
      btn('coNext',at,'找下处差异',false,off(focus<0)))+note('按对齐位置编号 · S 替换，D 漏字，I 多字，C 相同');
}
function alignment(l,data,nav){
  const v=l.v,{at,pages,items:[a]}=windowed(data.rows,v.pairPage,1);
  const choices=reference().lines.map((x,j)=>[x.id,(j+1)+' · '+short(x.text,16)]);
  if(!a.reference_id)choices.unshift(['','无对应参照']);
  return spread(h('参照')+readParts(v,'refViewPart',chunks(a.reference||'∅',32))+h('识读')+readParts(v,'hypViewPart',chunks(a.hypothesis||'∅',32)),
    nav+h('检查每一行的归属')+ranges('pairPage',at,pages,'一行')+
    (a.hypothesis_id==null?note('没有对应识读，整行计漏。'):sel('rtSwap',choices,a.reference_id||'','对应参照行'))+
    note('改配时交换对应行并清空旧分类。整页计算始终使用参照原序。')+
    row(btn('rtResetMap','','恢复原行序')+btn('proofTab','出处核对','出处核对')+btn('proofTab','对齐','去计算')));
}
function scores(l,r){
  const v=l.v,t=v.proofTab||'对齐',nav=menu(v,['对齐','设置','读序','录入']),kind=v.dataset||'F09',data=inputsForCER(l);
  if(t==='录入')return ingest(l,r,nav);
  if(t==='出处核对')return provenance(l,r,nav);
  if(data.error)return spread(h('材料尚不齐备')+note(data.error),nav+sources(v)+row(btn('proofTab','录入','录入材料')+(data.reset?btn('rtResetMap','','恢复原行序'):'')));
  if(t==='行对应'&&kind==='导入')return alignment(l,data,nav);
  const pair=kind==='导入'?row(btn('proofTab','行对应','检查行对应')+btn('proofTab','出处核对','出处核对')):'';
  if(t==='设置')return spread(
    kind==='练习'?h('参照 · 每行一段')+edit('tryRef','练习参照',v.tryRef??'斷其義\n說',true)+h('识读')+edit('tryHyp','练习识读',v.tryHyp??'断其義\n説',true):
    h(kind==='导入'?'先核原文和行对应':'讲义 5.2 · 局部工作转写')+note(kind==='导入'?data.title:'上海書店 1988 年影印本，PDF 序 78。第五周局部工作转写，去掉后加句号。与 1926 年公开页分开。')+pair,
    nav+sources(v)+h('哪几种写法算作同字？')+edit('customMap','字形映射 JSON',v.customMap??JSON.stringify(variants),true,500)+
    note('先作 NFC，再对两边按码点映射。空字符串表示排除该字。')+
    row(btn('coDefaultMap','','还原映射')+btn('coUseMap','','应用映射')+btn('proofTab','对齐','返回对齐')));
  if(data.blocked?.length)return spread(h('这份参照暂不能作为评测依据')+note(data.blocked.join('、')),nav+sources(v)+pair+note('仍可对读两份文本。补齐来源与规范、核对原图后再计数。'));
  let stats;
  try{stats=evaluate(data.rows,data.original,v,compareLines,cer);}
  catch(e){return spread(h('计算暂停')+note(e instanceof SyntaxError?'映射须用 JSON 对象，原文保留。':e.message),nav+sources(v)+btn('proofTab','设置','检查输入与映射'));}
  const line=Number(v.lineIndex||0),result=stats.rows[line-1]||stats.page;
  const options=row(btn('fold','',v.fold?'已映射 · 看原字':'应用字形映射',v.fold)+sel('denominator',[['N','分母 N'],['S+D+I+C','分母 S+D+I+C']],v.denominator||'N','分母'));
  const statsMode=t==='读序';
  const condition=note(data.title+' · '+(v.fold?'NFC 后映射':'仅 NFC')+(v.reverse?' · 识读行倒序模拟':''));
  if(statsMode){
    const list=[['同号行合计',stats.weighted],['行平均',stats.mean],['行中位数',stats.median],['按整页读序',stats.page.cer]];
    return spread('<div class="co-types">'+list.map(([k,n])=>'<p>'+k+'　<strong>'+pct(n)+'</strong></p>').join('')+'</div>'+condition,
      nav+sources(v)+options+btn('coReverse','',v.reverse?'还原行序':'倒转识读行序',v.reverse,off(data.rows.length<2))+
      note(data.rows.length<2?'只有一行。切到“练习”用两行材料比较。':'按行以原对应配对。整页去换行后拼接，倒转时只改变识读顺序。')+
      note(stats.undefined_lines.length+' 行分母为零，未计入平均与中位数。行合计保留全部增删。')+pair);
  }
  if(t==='表格'){
    const a=windowed(result.table,v.matrixRow,5),b=windowed(result.table[0],v.matrixCol,5);
    return spread('<table class="co-matrix"><caption>列为识读前缀长度</caption><thead><tr><th>参照</th>'+b.items.map((_,j)=>'<th>'+(b.at*5+j)+'</th>').join('')+'</tr></thead><tbody>'+
      a.items.map((line,i)=>'<tr><th>'+(a.at*5+i)+'</th>'+line.slice(b.at*5,b.at*5+5).map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>',
      nav+h('两个前缀相差几次编辑？')+note('行号为参照前缀长度。右下末格为两串文字的编辑距离。')+ranges('matrixRow',a.at,a.pages,'五行')+ranges('matrixCol',b.at,b.pages,'五列'));
  }
  const count=result.S+result.D+result.I;
  return spread(grid(result,v)+condition,nav+sources(v)+options+
    (stats.rows.length>1?sel('lineIndex',[[0,'整页原序或模拟'],...stats.rows.map((_,j)=>[j+1,'对应第 '+(j+1)+' 行'])],line,'计算范围'):'')+
    '<div class="rt-block metrics">'+note('S='+result.S+'　D='+result.D+'　I='+result.I+'　C='+result.C+'　N='+result.N)+
      big('CER = '+count+' / '+result.divisor+' = '+pct(result.cer))+'</div>'+
    note(kind==='F09'?'「說／説」「斷／断」依规范决定。「盡」变「姦」，文义也变了。':'每次编辑都算一次。哪些差异会改变文义？')+
    row(edit('meaning','记下改变文义的一处',v.meaning||'',false,120)+btn('proofTab','表格','距离表'))+pair);
}
export function proofBody(l,r){
  if(l.p.id==='D19')return conventions(l);
  if(im()&&l.v.proofImage!==sha()){
    for(const k of ['manualText','manualBox','boxEdit','pointText','markMemo','confirmed','pendingSource','refLine'])delete l.v[k];
    l.v.proofImage=sha();l.v.markPage=l.v.boxPage=l.v.seqPage=l.v.machinePage=0;
  }
  if(!im())return spread(h('等待原图'),row(btn('resources','','材料与记录')+btn('retry','','重试')));
  const t=l.v.proofTab;
  if(l.p.id!=='D20'&&(t==='录入'||t==='出处核对')){
    const nav=row(btn('proofTab','录入','录入')+btn('proofTab','出处核对','出处核对')+btn('proofTab','选框','回选框'));
    return t==='录入'?ingest(l,r,nav):provenance(l,r,nav);
  }
  return ({D16:damage,D17:direction,D18:fonts,D20:scores})[l.p.id](l,r);
}

async function run(l,whole){
  const v=l.v,id=l.p.id,box=crop(v),initial=state.material,series=key(l);
  l.job=new AbortController();
  const signal=l.job.signal;
  const check=()=>{
    if(signal.aborted||sha()!==initial.image.sha256||key(l)!==series)throw Error('本次操作已放弃。');
  };
  try{
    await l.guarded(async()=>{
      try{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        check();
        if(whole){
          const record=await S.runEngine(engine(v),()=>{},{signal,material:initial,pageId:id});
          pick(v,record);v.machinePage=v.machinePart=0;v.proofTab='整页';
          l.status='整页识读完成 · '+record.regions.length+' 个区域。';return;
        }
        const a=await cropPixels(box,initial),{kind,amount}=treatment(v),angle=modelAngle(engine(v));
        const jobs=id==='D16'?[[pp,a,true,'原行'],[pp,await canvasEffect(a,kind,amount),true,'处理后']]:
          id==='D17'?[[engine(v),a,false,'原样'],[engine(v),rotated(a,angle),false,'手转 '+angle+'°'],[engine(v),a,true,'自动']]:
            [[ndl,a,true,'NDL'],[pp,a,true,'PP']];
        const batch=crypto.randomUUID(),results=[];
        const ref=reference(),line=ref?.lines.find(x=>x.id===v.refLine);
        for(const [name,input,autoRotate,label] of jobs){
          check();
          const opts={sourceBox:box,autoRotate,manualRotation:id==='D17'&&input!==a?angle:0,batch,seriesKey:series,step:results.length};
          if(id==='D16'&&input!==a)opts.effect={kind,amount};
          const result=await runLine(l,name,input,opts,label,signal,true);
          if(id!=='D17'&&line&&ref===reference()&&mayEvaluate(ref)&&v.confirmed===refKey(l))
            result.comparison_reference=structuredClone({source:ref.source,line,bbox:box,image_sha256:sha()});
          results.push(result);
        }
        // 最后一次同步推理也可能阻塞点击。提交整组前先让出主线程。
        await new Promise(resolve=>setTimeout(resolve,0));
        check();
        l.job=null;l.status='正在保存本组…';l.render();
        state.records.push(...results);
        try{await save();}catch(e){state.records=state.records.filter(r=>!results.includes(r));throw e;}
        l.experiments=results;v.outPage=v.inputPage=v.infoPart=0;
        l.status='本机完成 · 最新一组 '+results.length+' 项。';
      }catch(e){
        if(signal.aborted){l.status='已取消保存，原记录保留。';return;}
        throw e;
      }
    });
  }finally{l.job=null;}
}
function setCrop(l,b){
  const v=l.v;
  if(b)(v.boxes||={})[sha()]=b;
  else if(v.boxes)delete v.boxes[sha()];
  delete v.confirmed;delete v.boxEdit;v.outPage=v.refPart=0;
}
function currentMark(v){return windowed(marks(),v.markPage,1).items[0];}
async function addMark(l,coords){
  const [x,y]=coords;delete l.v.markMemo;
  if(coords.length!==2||!coords.every(Number.isInteger)||x<0||y<0||x>=im().width||y>=im().height)throw Error('请输入原图内的两个整数。');
  (draft().damageMarks||=[]).push({x,y,image_sha256:sha(),kind:4,note:''});
  l.v.markPage=marks().length-1;delete l.v.pointText;await save();
}
async function annotate(l,k,value){
  const v=l.v,a=structuredClone(manual()),{at,items:[x]}=windowed(a,v.boxPage,1);
  if(k==='coBox'){
    const b=validCrop(value||v.manualBox,im());
    if(!b)throw Error('请先拖框或填写四个整数。');
    const c=v.manualClass||'正文';
    a.push({id:'manual-'+crypto.randomUUID(),class:c,kind:'LINE',bbox:b,order:a.length,text:'',
      after:c==='正文'?null:a.findLast(y=>y.class==='正文')?.id||null});
    v.boxPage=a.length-1;delete v.manualBox;
  }else if(k==='coDelete'){
    if(a.some(y=>y.after===x.id))throw Error('请先改挂或撤销所附小注。');
    a.splice(at,1);v.boxPage=Math.max(0,at-1);
  }else if(k==='anchorBox')x.after=value;
  else x.text=v.manualText??x.text;
  delete v.manualText;v.seqPage=v.seqPart=0;
  a.forEach((y,i)=>y.order=i);
  await addRecord(makeRecord({kind:'人工标注',regions:a},a,S.meta('manual','浏览器实时','本课人工框选')));
  l.status='已另存人工框与录文。';
}
function clearView(v){
  delete v.cellPage;v.matrixRow=v.matrixCol=v.lineIndex=0;
}
export async function proofOp(l,r,st,k,val,f){
  const v=l.v;
  if(k!=='coBlink')l.flash=false;
  if(['rtPaste','rtSession','rtFile','rtSwap','rtResetMap','rtSeverity','rtList'].includes(k)){
    const result=await routeOp(l,r,st,k,val,f);
    if(!['rtSeverity','rtList'].includes(k)){
      delete v.pendingSource;delete v.confirmed;clearView(v);v.dataset='导入';v.refViewPart=v.hypViewPart=0;
    }
    return result;
  }
  switch(k){
    case 'load':delete v.boxEdit;delete v.pendingSource;delete v.confirmed;v.markPage=v.seqPage=v.machinePage=v.outPage=v.boxPage=0;
      v.sampleId=val;delete v.manualText;delete v.manualBox;delete v.markMemo;return false;
    case 'record':case 'refLine':delete v.confirmed;v.refPart=0;return false;
    case 'coApply':{
      const b=validCrop(v.boxEdit??JSON.stringify(crop(v)),im());
      if(!b)throw Error('未填写行框。');
      setCrop(l,b);break;
    }
    case 'coDefault':setCrop(l,null);break;
    case 'coPreset':{
      if(val!==''){
        const x=r.regions.filter(x=>regionBBox(x)&&x.kind!=='TEXTBLOCK')[Number(val)];
        setCrop(l,validCrop(JSON.stringify(regionBBox(x).map(Math.round)),im()));
      }break;
    }
    case 'confirmCrop':v.confirmed=v.confirmed===refKey(l)?null:refKey(l);break;
    case 'coRun':case 'coPage':await run(l,k==='coPage');break;
    case 'coExport':file('week06-'+l.p.id+'-lines',latest(l));break;
    case 'coDemo':v.effect=val;v.proofTab='分屏';break;
    case 'coBlink':l.flash=!l.flash;break;
    case 'coImage':{
      const {kind,amount}=treatment(v),out=await canvasEffect((await S.pixels()).canvas,kind,amount);
      const a=document.createElement('a');a.download='week06-'+kind+'.png';a.href=out.toDataURL();a.click();break;
    }
    case 'coMark':await addMark(l,(v.pointText||'').split(/[,，]/).map(x=>x.trim()?Number(x):NaN));break;
    case 'coMemo':{
      const m=currentMark(v);m.note=v.markMemo??m.note;delete v.markMemo;await save();l.status='说明已保存。';break;
    }
    case 'markKind':currentMark(v).kind=+val;await save();break;
    case 'markPage':delete v.markMemo;return false;
    case 'coRemove':draft().damageMarks.splice(draft().damageMarks.indexOf(currentMark(v)),1);delete v.markMemo;await save();break;
    case 'coMarks':file('week06-damage-marks',{image:im(),marks:marks()});break;
    case 'coBox':case 'coText':case 'coDelete':case 'anchorBox':await l.guarded(()=>annotate(l,k,val));break;
    case 'coOrder':file('week06-order',{image:im(),mode:v.annotationOrder||'inline',sequence:order(v).map((x,i)=>({...x,order:i}))});break;
    case 'boxPage':delete v.manualText;return false;
    case 'annotationOrder':v.seqPage=v.seqPart=0;return false;
    case 'seqPage':v.seqPart=0;return false;
    case 'directionEngine':v.machinePage=v.outPage=0;return false;
    case 'pick':{
      const rs=records().filter(x=>x.engine.name===engine(v)&&!x.engine.params?.detectOnly).at(-1)?.regions||[];
      v.machinePage=Math.max(0,xycut(rs.filter(x=>regionBBox(x)&&x.kind!=='TEXTBLOCK'),'vertical-rtl').order.indexOf(val));
      v.machinePart=0;break;
    }
    case 'machinePage':v.machinePart=0;return false;
    case 'inputPage':v.infoPart=0;return false;
    case 'coCheck':v.coverage=v.pendingCoverage??v.coverage;break;
    case 'coRare':delete v.pendingCoverage;v.coverage='德徳𠮷吉';break;
    case 'language':v.sourceExamplePart=0;return false;
    case 'coRule':{
      const j=Number(v.ruleIndex||0);
      const text=v.ruleDraft?.[j]??draft().conventions[j];
      await l.guarded(async()=>{
        await ready;
        await commitRule(draft(),j,text,save,()=>get('classroom'));
        if(v.ruleDraft?.[j]===text)delete v.ruleDraft[j];
        l.status='已保存第 '+(j+1)+' 条，已读回核对。';
      });
      break;
    }
    case 'coRules':file('week06-rules',{conventions:draft().conventions});break;
    case 'metaTier':case 'coVerified':case 'coMeta':{
      const current=reference();if(!current)throw Error('请先选择同图参照。');
      const x=v.pendingSource||={...current.source};
      if(k==='metaTier')x.tier=val;
      if(k==='coVerified')x.verified=!x.verified;
      if(k==='coMeta'){
        current.source={...x};delete v.pendingSource;delete v.confirmed;await synchronize();l.status='已保存参照信息。';
      }break;
    }
    case 'coSource':v.dataset=val;v.reverse=false;clearView(v);if(v.proofTab!=='设置')v.proofTab='对齐';break;
    case 'pairPage':v.refViewPart=v.hypViewPart=0;return false;
    case 'coDefaultMap':v.customMap=JSON.stringify(variants);clearView(v);break;
    case 'coUseMap':v.proofTab='对齐';v.fold=true;clearView(v);break;
    case 'fold':case 'coReverse':{
      const prop=k==='fold'?'fold':'reverse';v[prop]=!v[prop];delete v.cellPage;break;
    }
    case 'lineIndex':delete v.cellPage;return false;
    case 'coNext':{
      const d=inputsForCER(l),stats=evaluate(d.rows,d.original,v,compareLines,cer);
      const a=(stats.rows[Number(v.lineIndex)-1]||stats.page).path;
      const changed=a.map((x,i)=>x.op==='C'?-1:Math.floor(i/7)).filter(i=>i>=0);
      v.cellPage=changed.find(i=>i>+val)??changed[0]??0;break;
    }
    default:return false;
  }
  return true;
}
async function paint(l,svg){
  const v=l.v,{kind,amount}=treatment(v),line=v.proofTab==='试读';
  const a=line?await cropPixels(crop(v)):(await S.pixels()).canvas;
  const b=await canvasEffect(a,kind,amount);
  if(!svg.isConnected)return;
  const w=a.width,t=a.height;
  const data=c=>c.getContext('2d').getImageData(0,0,w,t);
  const one=data(a),two=data(b);
  let n=0;
  for(let i=0;i<one.data.length;i+=4)if(one.data[i]!==two.data[i]||one.data[i+1]!==two.data[i+1]||one.data[i+2]!==two.data[i+2])n++;
  l.querySelector('[data-pixels]').textContent=(kind==='otsu'?'大津阈值 '+otsuThreshold(one)+' · ':kind==='threshold'?'阈值 '+Math.round(amount*255)+' · ':'')+
    n.toLocaleString()+' / '+(w*t).toLocaleString()+' 像素变色';
  const image=(c,x,attr='')=>'<image width="'+w+'" height="'+t+'" x="'+x+'" href="'+c.toDataURL()+'" '+attr+'/>';
  svg.setAttribute('viewBox','0 0 '+(line?w*2+4:w)+' '+t);
  svg.innerHTML=image(a,0)+(line?image(b,w+4):image(b,0,'data-overlay=""')+
    '<line stroke="white" stroke-width="2" vector-effect="non-scaling-stroke" y1="0" y2="'+t+'"/>');
  if(line)return;
  const overlay=svg.querySelector('[data-overlay]'),bar=svg.querySelector('line');
  const split=()=>{
    const p=v.split??.5;
    overlay.style.clipPath='inset(0 0 0 '+p*100+'%)';bar.setAttribute('x1',w*p);bar.setAttribute('x2',w*p);
  };
  split();
  if(l.flash){
    overlay.style.clipPath='none';bar.style.display='none';
    const step=()=>{if(!svg.isConnected||!l.closest('deck-slide').classList.contains('current')||!l.flash){l.flash=false;return;}
      overlay.style.visibility=overlay.style.visibility==='hidden'?'visible':'hidden';l.flashTimer=setTimeout(step,1100);};
    l.flashTimer=setTimeout(step,1100);
  }
}
export function proofHydrate(l){
  const v=l.v,svg=l.querySelector('.co-pixels'),board=l.querySelector('.co-board');
  clearTimeout(l.flashTimer);
  if(l.busy&&!l.job){
    for(const control of l.querySelectorAll('button,select,input,textarea'))control.disabled=true;
  }
  if(svg)paint(l,svg).catch(e=>{if(svg.isConnected){l.status=e.message;l.renderStatus();}});
  for(const a of l.querySelectorAll('[data-proof]')){
    a.oninput=()=>{
      const k=a.dataset.proof;
      if(k==='ruleText')(v.ruleDraft||={})[v.ruleIndex||0]=a.value;
      else if(k==='coverage')v.pendingCoverage=a.value;
      else if(k.startsWith('meta_'))(v.pendingSource||={...reference().source})[k.slice(5)]=a.value;
      else v[k]=a.value;
      if(['tryRef','tryHyp','customMap'].includes(k))clearView(v);
      l.persist();
    };
  }
  for(const a of l.querySelectorAll('[data-slider]')){
    a.oninput=()=>{a.nextElementSibling.textContent=a.value+'%';};
    a.onchange=()=>{
      v[a.dataset.slider]=+a.value/100;l.flash=false;l.persist();l.render();
      l.querySelector('[data-slider="'+a.dataset.slider+'"]')?.focus({preventScroll:true});
    };
  }
  if(board){
    let start;
    const coords=e=>{
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
      if(p.x<0||p.y<0||p.x>=im().width||p.y>=im().height)return null;
      return point(p.x,p.y,im().width,im().height);
    };
    board.onpointerdown=e=>{start=coords(e);if(start)board.setPointerCapture(e.pointerId);};
    board.onpointercancel=()=>{start=null;};
    board.onpointerup=e=>{
      const end=coords(e);
      if(!start||!end||l.busy)return;
      const box=rectangle(start,end);
      if(l.p.id==='D16')l.guarded(async()=>{await addMark(l,end);l.persist();l.status='已标在原图。';});
      else if(box[2]>2&&box[3]>2)l.guarded(async()=>{await annotate(l,'coBox',JSON.stringify(box));l.persist();});
      start=null;
    };
  }
}
