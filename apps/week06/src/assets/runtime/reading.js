// 第六周 1.3–2.2。候选，未经教师确认。
import {state,save} from './storage.js';
import * as S from './services.js';
import {pageKey,chunks,windowed,marked,cutPart} from './opening-core.mjs';
import {clamp,mean,permutation,move,cutLine,orderData,recoverOrder,commonLines,tokens,lessonPath,symbols,observation,paired,oldXML,selection,misses,issues} from './reading-core.mjs';
import {regionBBox,iou} from '../modules/ocr/record.mjs';
import {xycut} from '../modules/ocr/xycut.mjs';
import {pointerDrag} from '../modules/ocr/pointer-drag.js';
import {collapseCTC} from '../modules/ocr/ctc.mjs';
import {ctcPlayback} from '../modules/ocr/ctc-playback.mjs';
import {decodedPositions} from '../modules/ocr/candidate-focus.mjs';
import {confidenceRows,halfCount,sortConfidence} from '../modules/ocr/confidence-view.mjs';
import {networkPixels} from '../modules/ocr/inplace-experiment.mjs';
import {runLine,cropPixels,actionVision} from './vision-pages.js';
import {runControlled,loadLegacy} from './controlled-experiments.js';
const {esc:E,DATA,download}=window.Deck;
const pp='pp-ocrv6',ndl='ndlocr-lite',dots='dots.ocr';
const title=s=>'<h3>'+E(s)+'</h3>',result=s=>'<p class="folio-answer" aria-live="polite">'+E(s)+'</p>';
const tiny=(s,n=9)=>Array.from(String(s??'')).slice(0,n).join('');
const lineName=x=>x.text?tiny(x.text,7):x.class;
const prob=n=>!Number.isFinite(n)?'—':n>0&&n<.001?n.toExponential(2):n.toFixed(4);
const coded=(s,cls='')=>'<div class="rd-code '+cls+'">'+E(s)+'</div>';
const keyOf=r=>r?pageKey(r):'';
const tab=(arr,k,v)=>row(list(arr.map(a=>Array.isArray(a)?a:[a,a]),k,v));
const input=(k,val,label,n=60)=>'<input type="text" data-edit="'+k+'" aria-label="'+label+'" maxlength="'+n+'" value="'+E(val)+'">';
const blocked=x=>x?'disabled':'';
let row,btn,sel,list,spread,pageImage,note,showCrop,ranges,frac,nav,scope,mode,readParts,pick;
export function readingTools(ui){
  ({row,btn,sel,list,spread,pageImage,note,showCrop,ranges,frac,nav,scope,mode,readParts,pick}=ui);
}
export const readingWords={D05:['XY切分','阅读顺序'],D06:['交并比','阅读顺序'],D07:['连接时序分类','字符集'],D08:['语言先验','字符集'],D09:['置信度','校准']};
export const isReading=l=>!!readingWords[l.p.id];
const empty=text=>spread(title('核对所用记录'),note(text)+btn('resources','','材料与记录'));
function shortCrop(x,st,locked=false){
  const text=Array.from(x.text??''),b=regionBBox(x),n=Math.max(1,Math.ceil(text.length/6)),i=clamp(st.segment,n);
  if(!b)return note('原记录没有框位置。');
  const piece=cutPart(b,text.length,i);
  return '<div class="rd-sample">'+showCrop(state.material.dataUrl,state.material.image,piece.crop,b[3]>b[2])+
    '<strong>'+E(text.slice(i*6,i*6+6).join('')||x.class)+'</strong></div>'+
    (n>1&&!locked?row(btn('segment',i-1,'上段',false,blocked(!i))+'<b>估切 '+(i+1)+' / '+n+'</b>'+btn('segment',i+1,'下段',false,blocked(i+1===n))):'');
}
function orderModel(l,r,st){
  const manual=l.p.id==='D06',isDots=manual&&r.engine.name===dots;
  const regs=r.regions.filter(x=>regionBBox(x)&&x.kind!=='TEXTBLOCK'&&(!st.linesOnly||typeof x.text==='string'));
  const dir=st.dir||'vertical-rtl',vertical=dir==='vertical-rtl';
  const {order:base,cuts}=xycut(regs,dir);
  const auto=isDots?[...regs].sort((a,b)=>a.order-b.order).map(x=>x.id):base;
  const order=!isDots&&permutation(st.order,auto)?st.order:auto;
  const byId=id=>regs.find(x=>x.id===id);
  const id=order.includes(st.id)?st.id:order[0],i=order.indexOf(id);
  return {regs,manual,isDots,auto,order,byId,dir,vertical,cuts,id,i};
}
function layout(l,r,st){
  if(!r)return empty('请选择页影，载入带坐标的真实记录。');
  const m=orderModel(l,r,st),{regs,manual,isDots,auto,order,byId,dir,vertical,cuts,id,i}=m;
  const filters=row((isDots?'':list([['vertical-rtl','竖排 · 右起'],['horizontal-tb','横排 · 上起']],'rdDir',dir))+
    btn('rdLines','','限文字行',st.linesOnly));
  if(!regs.length)return spread(title('没有可排的框'),filters+note('请取消筛选，或换有坐标的记录。'));
  const step=clamp(st.step,cuts.length+1),c=cuts[step-1],x=byId(id);
  const overlay=manual?'':cuts.slice(0,step).map((cut,j)=>{
    const [x1,y1,x2,y2]=cutLine(cut,z=>regionBBox(byId(z)));
    return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" vector-effect="non-scaling-stroke" stroke="'+(j+1===step?'#c2360f':'#265d9d')+'" stroke-width="'+(j+1===step?4:2)+'"/>';
  }).join('');
  const marks=order.map((a,j)=>{
    if(!manual&&step<cuts.length&&a!==id)return '';
    const [left,y,w,h]=regionBBox(byId(a));
    return '<text x="'+(left+w/2)+'" y="'+(y+Math.min(32,h*.72))+'" text-anchor="middle" font-size="30" font-weight="bold" stroke="#fff" stroke-width="6" paint-order="stroke" fill="'+(a===id?'#ad3119':'#003c38')+'">'+(j+1)+'</text>';
  }).join('');
  l.visionOrder=order;
  const image=pageImage(l,r,x,regs,'<g pointer-events="none">'+overlay+marks+'</g>');
  if(!manual){
    const d=c?(c.axis?'上、下':vertical?'右、左':'左、右'):'';
    const counts=c?(vertical&&!c.axis?[...c.groups].reverse():c.groups).map(a=>a.length):[];
    const other=xycut(regs,vertical?'horizontal-tb':'vertical-rtl').order;
    return spread(image,filters+title('哪一条空白能贯穿这一块？')+
      row(btn('rdStep',0,'从头')+btn('rdStep',step-1,'上一刀',false,blocked(!step))+'<b>'+step+' / '+cuts.length+'</b>'+btn('rdStep',step+1,'下一刀',false,blocked(step===cuts.length))+btn('rdStep',cuts.length,'到底'))+
      (c?result((c.axis?'横切':'竖切')+' · 空白 '+Number(c.width.toFixed(2))+' px')+
        note('第 '+step+' 刀取 '+(c.axis?'y':'x')+' = '+Number(c.position.toFixed(2))+'。按'+d+'先后分得 '+counts.join(' 和 ')+' 个框。'):
        note('共 '+regs.length+' 框，按投影空隙递归切分。没有贯通的空隙时按坐标排。'))+
      nav(order.map(byId),x,st)+result(id+' · 竖排第 '+((vertical?i:other.indexOf(id))+1)+' ／ 横排第 '+((vertical?other.indexOf(id):i)+1))+
      note('同一框的最终序位 · 本页演算。可只看文字行，比较排除检测框后的变化。'),'rd-order');
  }
  const z=st.z||'排读序';
  const tabs=tab(['排读序','核对原行','存取与依据'],'rdZ',z);
  const dotsRun=S.currentRecords().filter(t=>t.engine.name===dots).at(-1);
  const previous=S.currentRecords().find(t=>pageKey(t)===l.v.rulesKey&&!t.engine.params?.experiment);
  const switcher=isDots?btn('rdRules','','回到人工顺序',false,blocked(!previous&&!S.lastRecord(ndl))):btn('rdDots','','dots.ocr 读序',false,blocked(!dotsRun));
  if(z==='核对原行')return spread(image,tabs+nav(order.map(byId),x,st)+shortCrop(x,st)+note(id+' · '+x.class+' · 序位 '+(i+1)+'。小字是否并入正文，取决于录文用途。'));
  if(z==='存取与依据')return spread(image,tabs+row(switcher+btn('rdExport','','导出读序'))+
    (isDots?note('按 dots.ocr 原记录的区域排列。与行框粒度不同，不逐号配对。'):
    '<label>读回同图、同记录、同规则的顺序<input data-op="rdImport" type="file" accept=".json"></label>')+
    row(btn('rdHealth','','检查本机服务')+btn('rdLocal','','本机运行 dots.ocr',false,blocked(!l.health?.loaded)))+
    (!dotsRun?'<a href="assets/materials/figure-6.png" target="_blank" rel="noopener">无同图记录 · 另看官方示例 ↗</a>':'')+
    readParts(st,'rdPart',['同一页可随研究用途采用不同读序。Kiessling，2026，讲义 1.3 教学转述，非已出版译文。','检测框交并比 = 交集面积 ÷ 并集面积。两框完全重合，仍可能排在不同位置。','LayoutReader 从已知顺序的文档学习排序。Kiessling 把检测与排序合在一步，文中评测未覆盖竖排。']));
  const start=Math.floor(i/4)*4;
  const items=order.slice(start,start+4).map((a,k)=>{
    const orig=auto.indexOf(a),n=start+k;
    return '<div tabindex="0" role="button" data-d06-item="'+E(a)+'" '+(isDots?'':'data-rd-drag="'+E(a)+'" data-rd-drop="'+E(a)+'"')+' aria-pressed="'+(a===id)+'"><b>'+(n+1)+'</b><span>'+E(lineName(byId(a)))+'</span><span class="'+(orig===n?'':'rd-change')+'">'+(orig+1)+'</span></div>';
  }).join('');
  return spread(image,tabs+(isDots?row(switcher+note('dots.ocr 原区域，保留机器顺序')):filters)+
    '<div class="rd-stack"><p><span>'+(isDots?'序位':'人工')+'</span><span>所选行或类别 · '+order.length+' 框</span><span>'+(isDots?'原序':'规则')+'</span></p>'+items+'</div>'+
    row(btn('pick',order[start-1],'上组',false,blocked(!start))+btn('pick',order[start+4],'下组',false,blocked(start+4>=order.length))+
      (isDots?'':btn('rdReset','','复原')+switcher))+
    note(isDots?'按图中编号回查。各区域字数不同。':'拖动或选中后按 ↑ ↓ 跨组移动。与规则不同的序位有 '+order.filter((a,j)=>a!==auto[j]).length+' 处。'),'rd-order');
}


const choices=(opts,op,i,label)=>row(btn(op,i-1,'上一项',false,blocked(!i))+sel(op,opts.map((s,k)=>[k,s]),i,label)+btn(op,i+1,'下一项',false,blocked(i+1===opts.length)));
const bars=pos=>'<div class="rd-bars">'+(pos?.candidates||[]).slice(0,5).map(c=>'<p><b>'+E(c.text==='<blank>'?'－':c.text||'空')+'</b><meter value="'+Number(c.prob)+'" min="0" max="1"></meter><span>'+prob(c.prob)+'</span></p>').join('')+'</div>';
function ctc(l,r,st){
  const v=l.v,z=v.ctcView||'合并',tabs=tab(['合并','概率','实算','网络'],'rdCTC',z);
  if(z==='合并'){
    const s=v.manualText??l.p.ui_copy.c001,a=tokens(s),c=collapseCTC(a);
    return spread('<div class="rd-example">'+title('两个「盡」怎样都留下来？')+
      coded('盡　盡　盡　→　盡')+coded('盡　－　盡　→　盡盡')+
      note('识读整行，逐条判断。先合并相邻重复，再删去所有的空白符「－」。重文符是否展开另按录文规范。')+'</div>',
      tabs+note('教学构造 · 选例或改写序列，回车演算')+
      row(list([l.p.ui_copy.c001,...l.p.ui_round2.manual].map((a,i)=>[a,i?a:'盡其理']),'rdExample',s))+
      row(input('manualText',s,'手动序列',32)+btn('rdApply','','演算'))+
      (a.length?note('合并相邻重复')+coded(c.merged.join(' '))+result('删空白 → '+(c.text||'空串')):note('请输入判断序列。')),'rd-ctc');
  }
  if(z==='概率'){
    const table=DATA.fixed.checks.find(x=>x.id==='F18').probabilities,values=v.rdPicks||[],o=lessonPath(table,values,collapseCTC);
    const grid=table.map((col,i)=>'<section><b>'+(i+1)+'</b>'+col.slice(0,2).map((a,j)=>btn('rdProb',i+'-'+j,a.text+' '+a.prob,(values[i]||0)===j,'aria-label="第'+(i+1)+'条 '+a.text+' '+a.prob+'"')).join('')+'</section>').join('');
    return spread(title('每条选一项 · 教学概率')+'<div class="rd-grid">'+grid+'</div>'+note('这里只列前两项。「其他」合计了多个候选，未参与演算。'),
      tabs+row(btn('rdBest','','每条取最大')+btn('rdAlt','','第 3 条改取盡'))+
      coded(o.input.join(' '))+result('合并后删空白 → '+o.text)+
      note('所选路径概率 = 逐条概率连乘 = '+o.prob.toFixed(6))+
      note('列出的 256 条路径中，'+o.count+' 条得到此串，概率小计 '+o.sum.toFixed(6)+'。完整串概率需加总所有同串路径。')+
      note(values.some(Boolean)?'此处改选了路径。最大路径与概率最大的字符串也可能不同。':'保留项的均值 = ('+o.kept.map(x=>x.prob).join(' + ')+') ÷ '+o.kept.length+' = '+o.average.toFixed(2)),'rd-ctc');
  }
  if(z==='网络'){
    const type=v.networkView||'Kraken',items=type==='Kraken'?l.p.ui_round2.vgsl:type==='PP 图'?DATA.ppGraph.nodes:l.traceMeta?.nodes||[];
    const i=clamp(v.netIndex,items.length),a=items[i],ch=a?.channels?.[v.netCh||0];
    const controls=tabs+tab(['Kraken','PP 图','PP 追踪'],'rdNetwork',type);
    const graph=type==='Kraken'?'<div class="rd-steps">'+items.map((x,j)=>btn('rdNode',j,j+' · '+x.code,i===j)).join('')+'</div>':
      type==='PP 图'?title('PP-OCRv6 · '+items.length+' 个算子')+note('静态计算图。只有读入相符的实测追踪后才能看到中间激活。')+coded(a.op+' · '+a.name):
        '<label>载入对应模型的追踪 JSON 与 PNG<input type="file" data-op="rdTrace" multiple accept=".json,.png"></label>'+
        (ch&&l.traceImages?.[ch.file]?'<img class="rd-layer" alt="选中通道的激活" src="'+E(l.traceImages[ch.file])+'">':note('未载入该通道图像。'));
    return spread(graph,controls+(a?choices(items.map((x,j)=>j+' · '+(x.name||x.code)),'rdNode',i,'网络层'):'')+
      (type==='Kraken'?result(a.shape)+note(a.text)+note('高 × 宽 × 通道，按宽 1000 的输入推算。末层 Softmax 为每条分配概率。'):
        type==='PP 图'?readParts(v,'ppPart',a.outputs.flatMap(o=>chunks(o.name+' · '+JSON.stringify(o.shape),65))):
        a?note(a.name+' · '+JSON.stringify(a.shape))+(ch?sel('netCh',a.channels.map((c,j)=>[j,'通道 '+c.id]),v.netCh||0,'通道')+note('平均绝对激活 '+ch.mean_abs_activation):note('无通道数据')):note('追踪文件只在当前窗口查看。')),'rd-ctc');
  }
  const regs=(r?.regions||[]).filter(x=>regionBBox(x)),x=regs.find(a=>a.id===st.id)||regs.find(a=>a.text==='史')||regs[0];
  if(!x)return spread(title('暂无可读行'),tabs+note('请从材料与记录载入带框的识读结果。'));
  const saved=S.currentRecords().filter(y=>y.engine.params?.readingLine===keyOf(r)&&y.engine.params?.region===x.id).at(-1);
  const replay=r.engine.name===pp&&x.recognition_trace;
  const live=saved&&st.take!=='整页';
  const y=live?saved.regions[0]:x,t=live?y.recognition_trace:replay;
  const frames=t?.positions?.length?ctcPlayback(t.positions,t.blank_id):[],i=clamp(st.frame,frames.length),f=frames[i],j=Math.max(0,f?.t||0),p=t?.positions?.[j];
  const controls=tabs+nav(regs,x,st)+row(btn('rdLine','','PP 重读此框',false,blocked(l.busy))+
    (saved&&replay?list([['整页','整页记录'],['重读','单框记录']],'rdTake',live?'重读':'整页'):''));
  const raw=t?.input,hasPixels=raw&&(raw.chw||raw.rgba||raw.data);
  l.rdPixels=hasPixels?raw:null;
  const view=st.ctcDetail||'逐步',left=shortCrop(x,st)+
    (t?note((live?'单框 · '+saved.engine.elapsed_ms.toFixed(0)+' ms':'整页 · '+mode(r))+' · 输入 '+(raw?raw.width+' × '+raw.height:'未登记')+' · '+t.positions.length+' 个窄条')+
      (hasPixels?'<canvas class="rd-pixels" aria-label="实际网络输入"></canvas>':''):'');
  if(!f)return spread(left,controls+note('这份记录没有 PP 逐条概率。可换 PP 回放，或校验 PP 识读权重后重读。'));
  const stops=frames.map((a,h)=>a.line===3?h:-1).filter(h=>h>=0);
  return spread(left,controls+tab(['逐步','候选','均值'],'rdDetail',view)+
    row(btn('rdFrame',0,'从头')+btn('rdFrame',i-1,'上步',false,blocked(!i))+btn('rdFrame',i+1,'下步',false,blocked(i===frames.length-1))+
        btn('rdFrame',stops.find(h=>h>i)??frames.length-1,'下一字')+btn('rdFrame',frames.length-1,'到底'))+
    (view==='均值'?average(y,st):note('步骤 '+(i+1)+' / '+frames.length+' · '+(f.t<0?'即将读取首条':'窄条 '+(j+1))+' · '+f.note)+
      (view==='逐步'?coded(l.p.ui_round2.pseudocode[f.line])+note('当前 '+(f.t<0?'未读取':(p.id===t.blank_id?'－':p.text)+' '+prob(p.prob))+' · 空白编号 '+(t.blank_id??0))+
        result('已输出 '+(f.text||'∅')):bars(p))),'rd-real');
}
function average(x,st){
  const a=x?.chars||[];
  if(!a.length)return note('未保存逐字概率，无法复算均值。');
  const {at,pages,items}=windowed(a,st.charPage,4);
  return coded(items.map(c=>c.text+' '+prob(c.prob)).join('　'))+(pages>1?ranges('rdChar',at,pages,'组'):'')+
    note('原值之和 ÷ '+a.length+' = '+prob(mean(a.map(c=>c.prob)))+' · 记录 '+prob(x.rec_score)+'。显示值经舍入。');
}


function alphabet(l,r,tabs){
  const v=l.v,q=v.charText??l.p.ui_copy.c001,a=symbols(DATA.charset,q);
  const {items,at,pages}=windowed(a,v.symPage,3);
  const hits=(r?.regions||[]).filter(x=>x.text&&a.some(y=>x.text.includes(y.c)));
  const i=clamp(v.hit,hits.length),x=hits[i];
  const names=items.map(y=>'<p><strong>'+E(y.c)+'</strong><span>'+y.code+'</span><b>'+(y.index<0?'不在表内':'索引 '+y.index)+'</b></p>').join('');
  return spread(title('NDL 字表 · '+Array.from(DATA.charset).length+' 字')+
    row(input('charText',q,'输入待查字',16)+btn('rdApply','','查字'))+
    '<div class="rd-letters">'+names+'</div>'+(pages>1?ranges('symPage',at,pages,'组'):'')+
    note('保留原字形 · 索引从 0 起。字表决定有哪些选择。'),
    tabs+title('所选记录实际读出了哪些字？')+
    (x?shortCrop(x,{segment:Math.floor(Array.from(x.text).findIndex(c=>a.some(y=>y.c===c))/6)},true)+
      choices(hits.map(y=>y.id+' · '+lineName(y)),'hit',i,'命中行')+
      note('本行命中 '+[...new Set(Array.from(x.text).filter(c=>a.some(y=>y.c===c)))].join('、')+' · '+r.engine.name+'，逐字匹配。'):note(q?'当前记录未命中。查无结果不等于原页无此字。':'请先输入要查的字。')),'rd-abc');
}
function zoom(rec,g){
  if(!rec)return '';
  const [w,h]=rec.engine.params.input_shape;
  const edit=g.conditions.at(-1).edits.at(-1).cell;
  const cells=[edit,g.targetCell];
  return '<div class="rd-zoom">'+cells.map(([a,b,c,d],i)=>
    '<svg role="img" aria-label="'+(i?'目标格':'改动格')+'" viewBox="'+[a,b,c,d].join(' ')+'"><image width="'+w+'" height="'+h+'" href="'+E(rec.raw.input_png)+'"/></svg>').join('')+'</div>';
}
function variants(l,r){
  const v=l.v,z=v.letterView||'换前字',tabs=tab(['换前字','查字表','逐位看','实验失效'],'rdView',z);
  if(z==='查字表')return alphabet(l,r,tabs);
  if(state.material?.image.sha256!==DATA.sources.find(x=>x.id==='shide_public').sha256)
    return spread(title('实验对应 1926 年本《史德》'),tabs+note('当前图与实验底图不同。可查字表，或载入公开页。')+btn('load','shide_public','载入公开《史德》'));
  const last=v.groupId||'title',groupId=z==='实验失效'?(v.advanced||'mask'):z==='逐位看'?last:last==='body'?'body':'title';
  const engine=v.engine8||ndl;
  const engineTabs=list([[ndl,'NDL'],[pp,'PP']],'engine8',engine);
  if(groupId==='legacy'){
    const arr=(l.experiments?.length?l.experiments:l.legacyExperiments||[]).filter(t=>t.engine.name===engine),a=arr[0];
    const examples=arr.length===3?arr.slice(0,2):arr;
    const oldPair=examples.map(rec=>{
      const info=rec.regions[0],rot=info.recognition_trace?.input;
      const b64=atob(rec.raw.input_png.split(',')[1].slice(0,32));
      const dim=i=>b64.charCodeAt(i)*256+b64.charCodeAt(i+1);
      return '<section><b>'+E(rec.engine.params.experiment.split('：').at(-1))+'</b>'+
        '<img alt="构造输入" src="'+E(rec.raw.input_png)+'"><strong>'+E(info.text||'无输出')+'</strong>'+
        '<span>'+dim(18)+' × '+dim(22)+' px · '+(rot?.rotated||rot?.rotation?'转向':'原向')+'</span></section>';
    }).join('');
    return spread(a?'<div class="rd-comparison">'+oldPair+'</div>'+note(a.engine.date.slice(0,10)+' · '+(l.experiments?.length?'本次重跑':'课前回放'))+
      (arr[2]?note('旧遮字输出「'+arr[2].regions[0].text+'」'):''):title('拼行时还改变了什么？'),
      tabs+row(btn('rdGroup','mask','原位遮字')+engineTabs)+title('还能把差异归因于前字吗？')+
      note('旧拼行改变了宽高比，预处理还会按比例决定是否转向。先查实际转向，再判断两次输入是否只差前字。')+
      row(btn('rdLegacy','','读旧记录')+btn('rdOld','stitch','重跑拼行')+btn('rdOld','mask','重跑遮字'))+
      row(input('tiles',v.tiles||'[[685,230,50,90],[685,325,50,90]]','拼行图块坐标',160))+
      note('拼行坐标可改。另选标题行的遮字起点。')+
      sel('maskStart',[[.25,'25%'],[.4,'40%'],[.75,'75%']],v.maskStart??.75,'遮字起点'),'rd-abc');
  }
  const g=l.p.controlled_experiments.find(a=>a.id===groupId),s=state.controlled_experiments?.[g.id],recs=s?.records||[];
  const pair=paired(g,recs,engine),has=pair.every(Boolean);
  const groups=z==='实验失效'?btn('rdGroup','legacy','拼行与旧遮字'):list([['title','标题'],['body','正文'],...(z==='逐位看'?[['mask','遮字']]:[])],'rdGroup',g.id);
  const bar=row(groups+engineTabs);
  const rerun=btn('rdRerun',g.id,'两模型重跑本组',false,blocked(l.busy));
  if(!has)return spread(title('尚无本组同模型结果'),tabs+bar+rerun);
  const source=(s.mode||'保存结果回放')+' · 1926 年本 · 行框 ['+g.sourceBox.join(', ')+']';
  if(z==='逐位看'){
    const conds=g.conditions,rec=recs.find(a=>a.engine.name===engine&&a.engine.params.condition_id===v.condId)||pair[1];
    const a=rec.regions[0],ps=decodedPositions(a.recognition_trace),j=clamp(v.pos8??observation(rec)?.step,ps.length),p=ps[j],params=rec.engine.params;
    const dims=a.recognition_trace.input;
    const proof=v.proof8||'候选';
    const view=proof==='候选'?choices(ps.map(a=>a.step+' · '+(a.text||'空')),'rdPos',j,'输出位置')+bars(p)+note((observation(rec)?.step===p?.step?'所选目标位':'仅此输出位')+' · 德 '+prob(p?.probes?.德)+'　徳 '+prob(p?.probes?.徳)):
      readParts(v,'proofPart',[rec.target_evidence.method,'目标格 ['+params.targetCell+']。'+(s.verification?.[0]?.outsidePixels==null?'此记录未附配对格外像素统计。':'配对格外改动 '+s.verification[0].outsidePixels+' 像素。'),'原尺寸输入 SHA-256 '+params.input_sha256,'网络输入 SHA-256 '+params.network_input_sha256,rec.engine.name+' · '+rec.engine.date+' · '+rec.engine.elapsed_ms+' ms']);
    return spread(title('实际网络输入 · '+dims.width+' × '+dims.height)+
      '<img class="rd-net" alt="识读网络输入" src="'+E(rec.raw.network_input_png)+'">'+
      note(source)+coded(a.text||'无输出')+(!observation(rec)?note('未定位目标。下列各位的概率不能归给目标字。'):''),tabs+bar+
      sel('rdCond',conds.map(c=>[c.id,c.label]),params.condition_id,'实验条件')+
      tab(['候选','依据'],'rdProof',proof)+view,'rd-pos');
  }
  const mask=g.id==='mask';
  const labels=mask?['原标题','遮住德格']:g.id==='body'?['前格为者','者换为文']:['前格为史','史换为才'];
  const cells=pair.map((a,j)=>{
    const p=observation(a);
    return '<section><b>'+labels[j]+'</b>'+(mask?'<img alt="标题行" src="'+E(a.raw.input_png)+'">':zoom(a,g))+
      '<strong>'+E(mask?(a.regions[0].text||'无输出'):(a.target_evidence.choice||'未定位'))+'</strong>'+
      (p?'<span>德　'+prob(p.probes?.德)+'</span><span>徳　'+prob(p.probes?.徳)+'</span>':note('目标未定位'))+'</section>';
  }).join('');
  const choices8=pair.map(a=>a.target_evidence.choice);
  const reading=choices8.every(Boolean)?choices8[0]===choices8[1]?'两次都读成「'+choices8[0]+'」':'字形选择发生变化':'至少一次未定位目标';
  return spread('<div class="rd-comparison">'+cells+'</div>'+note(source),
    tabs+bar+title(mask?'遮住目标，还能定位它吗？':'只改前一格，后一字变了吗？')+
    (mask?note('框下列出整行输出。遮住目标后，即使仍有字符输出，也不能把某个位置当作这个字的概率。'):
      result(reading)+note('每组红框内都是同一个「德」字。下方列出这一位置上两个候选字的概率。')+
      note('此处不能单凭概率变化区分图像影响与语言先验。正文与标题的尺寸也不同。'))+
    row(rerun+btn('rdToPos',g.id,'核查位置'))+
    note('教学构造输入 · 实际识读。'+(engine===ndl?'NDL 按序列候选查找。':'PP 按几何估算范围，取保留窄条。')),'rd-variant');
}


function confidence(l,r,st){
  if(!r||![ndl,pp].includes(r.engine.name))return empty('请换用 PP 或 NDL 的行记录。');
  const legacy=oldXML(r),isPP=r.engine.name===pp;
  const other=isPP?r:S.currentRecords().filter(y=>y.engine.name===pp&&!y.engine.params?.experiment&&!y.engine.params?.detectOnly).at(-1);
  // XML 的 CONF 只用于检测。配对 PP 取交并比最高的重叠框，并在屏上明示。
  const a=confidenceRows(r,other,!isPP);
  if(!a.length)return empty('这份记录没有识读文字。只检测的框不能用于行分比较。');
  const n=halfCount(a),z=st.scoreTab||'挑行',field=st.rank||'rec';
  const rows=sortConfidence(a,field+'_score'),regs=rows.map(x=>x.region);
  const t=rows.find(y=>y.region.id===st.id)||rows[0],x=t.region;
  const det=selection(a,'det',n),rec=selection(a,'rec',n),ids=st.ids||[];
  const tabs=tab(['挑行','两种选法','逐字复算'],'rdScore',z);
  const head=row(list([['det','检测 ↑'],['rec','识读 ↑']],'rdRank',field)+
    sel('pick',regs.map((y,j)=>[y.id,(j+1)+' · 行序 '+y.order+' '+tiny(y.text,3)]),x.id,'按分数选行'));
  const details=note((isPP?'PP 检测':legacy?'XML CONF':'NDL 检测')+' '+prob(t.det)+'　PP 识读 '+prob(t.rec));
  const body=pageImage(l,r,x,regs);
  const label=legacy?'1988 年本 · 初步目验，待核':'本记录没有对应的目验清单，漏错数未知。';
  if(z==='两种选法'){
    const hits=commonLines(a,det,rec);
    const summary=hits?'共同选中 '+hits.length+' / '+n+' 行':'分数不足，暂不能比较';
    const both=hits?.length>8;
    const numbers=both?'　✓ 表示共同选中':hits?.length?'　'+hits.join('、'):'';
    const line=field=>{
      const chosen=field==='det'?det:rec,lost=misses(a,chosen,legacy);
      return '<div class="rd-list"><b>'+(field==='det'?'检测':'识读')+'</b>'+
        (chosen?chosen.slice(4*(st.compareGroup||0),4*(st.compareGroup||0)+4).map(id=>btn('pick',id,'行 '+a.find(y=>y.region.id===id).region.order+(both&&det.includes(id)&&rec.includes(id)?' ✓':''),id===x.id)).join(''):note('分数不足'))+
        (lost?note('漏 '+lost.length+' / 7 行'): '')+'</div>';
    };
    return spread(body,tabs+title('各取最低 '+n+' 行，哪些相同？')+line('det')+line('rec')+
      (n>4?ranges('rdCompare',st.compareGroup||0,Math.ceil(n/4),'组'):'')+
      result(summary+numbers)+
      note('当前行序 '+x.order+' · '+tiny(x.text,8)+'。'+label)+details,'rd-score');
  }
  if(z==='逐字复算'){
    const pair=t.pp,score=pair&&iou(regionBBox(x),regionBBox(pair));
    return spread(body,tabs+head+details+
      (!isPP?note(pair?'同图 PP '+pair.id+' · 最大交并比 '+prob(score)+'，仅作位置配对。':'没有重叠的 PP 识读框。'):'')+
      average(pair,st)+note('检测分衡量框。PP 行分取保留字符的最大概率均值。两者都不能直接当成全行正确率。'),'rd-score');
  }
  const picked=ids.includes(x.id),lost=misses(a,ids,legacy);
  return spread(body,tabs+head+shortCrop(x,st)+details+
    row(btn('rdHalf',field,'取最低 '+n+' 行')+btn('rdMark',x.id,picked?'撤下此行':'选此行',picked)+btn('rdCheck','','核对 '+ids.length+'/'+n))+
    (st.checked&&legacy?note('初步目验 · 漏 '+lost.length+' / 7 行。行序 '+x.order+' · '+l.p.ui_round2.issues[x.order]+' · '+(issues.includes(x.order)?'改变文义':'未列入七行')):
      note(st.checked?label:'共 '+a.length+' 行，向上取半。按分数挑或自己选，行序沿用记录原号。')),'rd-score');
}
export function readingBody(l,r){
  const st=r?scope(l.v,r):{};
  l.rdPixels=null;
  switch(l.p.id){
    case 'D05':case 'D06':return layout(l,r,st);
    case 'D07':return ctc(l,r,st);
    case 'D08':return variants(l,r);
    case 'D09':return confidence(l,r,st);
  }
}
export async function readingDefaults(l){
  if(state.material?.image.sha256!==DATA.sources.find(s=>s.id==='shide_public').sha256)return;
  if(l.p.id==='D06'&&!S.lastRecord(dots)){
    const r=await S.loadDefaultRecord(dots);
    if(state.material.image.sha256===r.image.sha256){state.records.push(r);await save();}
  }
  if(l.p.id==='D08'&&l.v.advanced==='legacy')await loadLegacy(l);
  if(l.p.id==='D08'&&!state.controlled_experiments?.title){
    const res=await fetch('assets/materials/d08-round4-controlled.json.gz');
    if(!res.ok)throw Error('原位实验记录未载入。');
    const a=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
    state.controlled_experiments={...a,...state.controlled_experiments};await save();
  }
}
function edits(l){
  for(const el of l.querySelectorAll('input[data-edit]'))l.v[el.dataset.edit]=el.value;
}
function reorder(l,id,to){
  const r=l.visionRecord;if(!r||r.engine.name===dots||l.busy)return;
  const st=scope(l.v,r),m=orderModel(l,r,st);
  st.order=move(m.order,id,to);st.id=id;st.segment=0;l.focusOrder=id;
  l.persist();l.render();
}
export function readingHydrate(l){
  const v=l.v,inputs=l.querySelectorAll('[data-edit]');
  for(const el of inputs){
    el.oninput=e=>{if(!e.isComposing){edits(l);v.hit=v.symPage=0;l.persist();}};
    el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();edits(l);l.persist();l.render();l.querySelector('[data-edit]')?.focus();}};
  }
  if(l.rdPixels){
    const canvas=l.querySelector('.rd-pixels');
    if(canvas){
      const px=networkPixels(l.rdPixels);canvas.width=px.width;canvas.height=px.height;
      canvas.getContext('2d').putImageData(new ImageData(px.data,px.width,px.height),0,0);
    }
  }
  if(l.p.id!=='D06')return;
  if(!l.rdDrag){
    pointerDrag(l,({id,target})=>reorder(l,id,l.visionOrder.indexOf(target)),{drag:'data-rd-drag',drop:'data-rd-drop'});
    l.rdDrag=true;
  }
  for(const el of l.querySelectorAll('[data-d06-item]')){
    const id=el.dataset.d06Item;
    el.onclick=()=>{if(!el.isConnected)return;const st=scope(v,l.visionRecord);st.id=id;st.segment=0;l.focusOrder=id;l.persist();l.render();};
    el.onkeydown=e=>{
      if(e.isComposing)return;
      if(['Enter',' '].includes(e.key)){e.preventDefault();el.click();}
      if(['ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();e.stopPropagation();reorder(l,id,l.visionOrder.indexOf(id)+(e.key==='ArrowUp'?-1:1));
      }
    };
    if(l.focusOrder===id){el.focus({preventScroll:true});delete l.focusOrder;}
  }
}
async function real(l,fn){
  l.job=new AbortController();
  const signal=l.job.signal;
  await l.guarded(async()=>{
    await new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));
    if(signal.aborted)throw Error('已取消保存。');
    try{await fn(signal);l.status='本机运行完成。';}
    catch(e){if(signal.aborted)throw Error('已取消保存，旧记录保留。');throw e;}
  });
  l.job=null;
}
export async function readingOp(l,r,st,k,val,file){
  const v=l.v;
  if(k==='pick'){st.frame=st.charPage=0;delete st.take;}
  if(k==='engine8'){v.pos8=null;v.proofPart=0;}
  if(!k.startsWith('rd'))return false;
  edits(l);
  switch(k){
    case 'rdDir':case 'rdLines':{
      const m=orderModel(l,r,st);
      st.id=m.id;
      // 分别保留不同排读规则下的人工调整。
      const slot=()=>[st.dir||'vertical-rtl',!!st.linesOnly].join('/');
      (st.drafts||={})[slot()]=st.order;
      if(k==='rdDir')st.dir=val;else st.linesOnly=!st.linesOnly;
      st.step=st.segment=0;
      st.order=st.drafts[slot()];
      break;
    }
    case 'rdStep':st.step=+val;break;
    case 'rdZ':st.z=val;break;
    case 'rdPart':st.rdPart=+val;break;
    case 'rdReset':delete st.order;break;
    case 'rdDots':v.rulesKey=keyOf(r);pick(v,S.lastRecord(dots));break;
    case 'rdRules':pick(v,S.currentRecords().find(t=>pageKey(t)===v.rulesKey)||S.lastRecord(ndl));break;
    case 'rdExport':{
      const m=orderModel(l,r,st);
      download('week06-order.json',JSON.stringify(await orderData(r,m.dir,m.auto,m.order),null,2),'application/json');break;
    }
    case 'rdImport':{
      if(!file)break;
      const m=orderModel(l,r,st),data=JSON.parse(await file.text());
      if(data.direction!==m.dir)throw Error('请先切回导出时的排读方向。');
      const restored=await recoverOrder(data,r,m.auto,m.dir);
      if(l.visionRecord!==r||orderModel(l,r,st).dir!==m.dir||!permutation(m.auto,orderModel(l,r,st).auto))throw Error('记录或规则已切换，请在原记录重试。');
      st.order=restored;l.status='已恢复读序。';break;
    }
    case 'rdHealth':l.health=await S.dotsHealth();l.status=l.health.error||l.health.backend||'服务已响应。';break;
    case 'rdLocal':await l.guarded(async()=>{pick(v,await S.runDots('layout_all'));l.status='已保存本机读序。';});break;
    case 'rdCTC':v.ctcView=val;break;
    case 'rdApply':v.hit=v.symPage=0;break;
    case 'rdExample':v.manualText=val;break;
    case 'rdProb':{const [i,j]=val.split('-');(v.rdPicks||=[])[+i]=+j;break;}
    case 'rdBest':v.rdPicks=[];break;
    case 'rdAlt':v.rdPicks=[0,0,1];break;
    case 'rdNetwork':v.networkView=val;v.netIndex=v.netCh=v.ppPart=0;break;
    case 'rdNode':v.netIndex=+val;v.netCh=v.ppPart=0;break;
    case 'rdTrace':{
      const files=Array.from(file||[]),json=files.find(x=>x.name.endsWith('.json'));
      const t=json?JSON.parse(await json.text()):l.traceMeta;
      if(t?.model?.sha256!==DATA.ppGraph.model.sha256||!Array.isArray(t.nodes)||!t.nodes.length)throw Error('模型或追踪节点不符。');
      const images=json?{}:{...l.traceImages};
      for(const f of files.filter(x=>x.name.endsWith('.png'))){
        if(new Uint8Array(await f.slice(0,8).arrayBuffer()).join(',')!=='137,80,78,71,13,10,26,10')throw Error('无效通道图。');
        images[f.name]=await S.blobDataURL(f);
      }
      l.traceImages=images;l.traceMeta=t;v.netIndex=v.netCh=0;break;
    }
    case 'rdLine':{
      const regs=r.regions.filter(x=>regionBBox(x)),x=regs.find(a=>a.id===st.id)||regs.find(a=>a.text==='史')||regs[0];
      await real(l,async signal=>{
        await runLine(l,pp,null,{sourceBox:regionBBox(x),readingLine:keyOf(r),region:x.id,autoRotate:true},'所选行实算',signal);
        st.take='重读';st.frame=st.charPage=0;
      });break;
    }
    case 'rdTake':st.take=val;st.frame=st.charPage=0;break;
    case 'rdDetail':st.ctcDetail=val;break;
    case 'rdChar':st.charPage=+val;break;
    case 'rdFrame':st.frame=+val;break;
    case 'rdView':v.letterView=val;if(val==='换前字'&&v.groupId==='mask')v.groupId='title';v.pos8=null;break;
    case 'rdGroup':if(val==='legacy'&&!l.legacyExperiments)await loadLegacy(l);if(v.letterView==='实验失效')v.advanced=val;else v.groupId=val;v.pos8=null;v.condId='';break;
    case 'rdToPos':v.groupId=val;v.condId='';v.pos8=null;v.letterView='逐位看';v.proof8='候选';break;
    case 'rdCond':v.condId=val;v.pos8=null;v.proofPart=0;break;
    case 'rdPos':v.pos8=+val;break;
    case 'rdProof':v.proof8=val;v.proofPart=0;break;
    case 'rdLegacy':await loadLegacy(l);delete l.experiments;break;
    case 'rdOld':v.lineBox='[685,230,50,190]';v.maskStart??=.75;await real(l,signal=>actionVision(l,val,null,signal));break;
    case 'rdRerun':await real(l,signal=>runControlled(l,val,{crop:cropPixels,runLine,signal}));break;
    case 'rdScore':st.scoreTab=val;break;
    case 'rdRank':st.rank=val;delete st.id;st.charPage=st.segment=0;break;
    case 'rdHalf':{
      const other=S.currentRecords().filter(y=>y.engine.name===pp&&!y.engine.params?.experiment&&!y.engine.params?.detectOnly).at(-1);
      const a=confidenceRows(r,other,r.engine.name!==pp);
      const ids=selection(a,val,halfCount(a));
      if(!ids)throw Error('分数不足，未更改选择。');
      st.ids=ids;st.checked=false;st.id=ids[0];st.segment=st.charPage=0;break;
    }
    case 'rdMark':st.ids=marked(st.ids||[],val);st.checked=false;break;
    case 'rdCheck':{
      const n=halfCount(confidenceRows(r));
      if(st.ids?.length!==n)throw Error('请恰选 '+n+' 行，已选 '+(st.ids?.length||0)+' 行。');
      st.checked=true;break;
    }
    case 'rdCompare':st.compareGroup=+val;break;
  }
  return true;
}
