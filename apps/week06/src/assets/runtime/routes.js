// 第六周 D10–D15（D13 已并入 D12）。候选，未经教师确认。
import {state,save,addRecord} from './storage.js';
import * as S from './services.js';
import {chunks,windowed,choose,pageKey,threshold} from './opening-core.mjs';
import {regionBBox,iou} from '../modules/ocr/record.mjs';
import {transformImage} from '../modules/ocr/transform.mjs';
import {parseReading,parseReference,REFERENCE_TIERS} from '../modules/ocr/imports.mjs';
import {synchronize,sharedAlignment} from './import-panel.js';
import {deltaRows} from './round2-pages.js';
import {kimiProfile,hydrateKimi} from './v5/kimi.js';
import {EXAMPLES,IMG,shot} from './v5/d15.js';
import {candidates,canCompare,boxSelection,matchPeer,choosePeer,matchByBox,nextMapping,coversReference,lineDifferences,validCrop,geometryKey,follows,severity} from './routes-core.mjs';

const {esc:E,DATA,download}=window.Deck;
const pp='pp-ocrv6',ndl='ndlocr-lite',dots='dots.ocr',fl='florence-2';
const engines=[[pp,'PP'],[dots,'dots.ocr'],[fl,'Florence-2']];
const source=()=>state.material?.image;
const nameOf=k=>engines.find(a=>a[0]===k)?.[1]||k;
const h=s=>'<h3>'+E(s)+'</h3>',answer=s=>'<p class="folio-answer" aria-live="polite">'+E(s)+'</p>';
const small=(s,n=10)=>Array.from(String(s??'')).slice(0,n).join('');
const block=s=>'<div class="rt-block">'+s+'</div>';
const link=(url,label)=>'<a href="'+E(url)+'" target="_blank" rel="noopener noreferrer">'+E(label)+' ↗</a>';
const off=x=>x?'disabled':'';
let row,btn,sel,list,spread,pageImage,note,showCrop,ranges,nav,scope,mode,readParts,pick;
export function routeTools(ui){
  ({row,btn,sel,list,spread,pageImage,note,showCrop,ranges,nav,scope,mode,readParts,pick}=ui);
}
export const routeWords={D10:['流水线','词元','视觉语言模型'],D11:['交并比','边界框'],D12:['语言先验','参照转录'],D14:['手写文本识别','字符错误率'],D15:['几何变形','图像退化']};
export const isRoute=l=>!!routeWords[l.p.id];
const tabs=(k,values,v)=>row(list(values.map(x=>Array.isArray(x)?x:[x,x]),k,v));
const full=()=>S.currentRecords().filter(r=>!r.engine.params?.experiment);
const latest=name=>choosePeer(full(),{image:source()},name);
export const routeAvailable=(l,r)=>canCompare(r,l.p.id==='D11'&&l.v.dotsUnused);
export function routeRecord(l,records){
  const id=source()?.sha256,v=l.v;
  if(!id||l.p.id==='D10')return null;
  if(l.p.id==='D15')return latest(pp);
  if(l.p.id==='D12')return records.find(r=>pageKey(r)===v.responseKey)||latest('mllm')||latest(pp)||records.at(-1);
  return choose(records.filter(r=>routeAvailable(l,r)),id,v.wanted?.[id],pp);
}
function routeMap(l){
  const v=l.v,i=Number(v.routeIndex||0),s=l.p.ui_round2.stages[i];
  const text=[
    '若只漏掉一整行，先回到检测框。框里根本没有的字，识读器看不见。',
    '换成 <OCR>，只要求文字。改用 <OCR_WITH_REGION>，再查输出里有没有位置词元。',
    '把版面区的类别和顺序写进同一份结果。一个正文区可能跨过好几行。',
    '按提示写出的坐标也要画回原图。文字看起来通顺，仍可能指错位置。'
  ];
  const flow='<ol class="rt-flow">'+s.diagram.map((x,j)=>'<li><b>0'+(j+1)+'</b>'+E(x)+'</li>').join('')+'</ol>';
  const refs=[s.why,s.quote,s.source,s.depth].flatMap(x=>chunks(x,68));
  return spread(flow,
    tabs('routeIndex',[[0,'流水线'],[1,'多任务'],[2,'文档模型'],[3,'通用模型']],i)+
    note((i===3?'另作对照':'第 '+(i+1)+' 条路')+' · '+s.date)+h(s.title)+
    (v.showStudy?readParts(v,'studyPart',refs)+row(link(s.url,'核出处')+(i===2?link('assets/materials/figure-4.png','输入图')+link('assets/materials/figure-5.png','输出图'):'')):
    block(answer(['PP-OCRv6','Florence-2','dots.ocr','通用多模态模型'][i])+note(s.coordinates))+note(text[i]))+
    row(btn('rtStudy','',v.showStudy?'返回结构':'查原话与出处',v.showStudy)+btn('rtAdvance',(i+1)%4,'换一条路')),'rt-path');
}
function stageImage(l,r,x,regs,peers){
  const v=l.v;
  if(v.which==='分步'&&v.ppView==='概率图'){
    const p=r.raw?.probability;
    return p?.data?'<canvas class="rt-heat" aria-label="PP 检测响应"></canvas>'+note('越亮表示检测响应越高。阈值只改变显示。'):note('这份记录没有保存检测概率图。');
  }
  const mark=peers.map(({z},i)=>{
    if(!z||z.y===x)return '';
    const [a,b,w,t]=regionBBox(z.y);
    return '<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+t+'" style="stroke:'+['#4455bb','#a15808','#7834a3'][i]+';fill:none;stroke-width:5;stroke-dasharray:10 5"/>';
  }).join('');
  return pageImage(l,r,x,regs,'<g pointer-events="none">'+mark+'</g>');
}
function runControls(l){
  const v=l.v,k=v.runTarget||pp;
  const info=k===dots?(v.dotsUnused?'已停用。对框只用其余记录，原有记录仍保留。':l.health?.loaded?'服务就绪 · '+l.health.backend:'本机服务未就绪。可保留课前回放。'):
    (k===pp?'PP-OCRv6 · 约 29.6 MiB':'Florence-2 · q8 约 262.2 MiB，另有配置')+'，需先在课前检查页缓存。';
  const job=k===dots?row(sel('dotsMode',['layout_all','layout_only','ocr_only'].map(a=>[a,a]),v.dotsMode||'layout_all','提示方式')+btn('rtHealth','','检查服务')+btn('rtSkip','',v.dotsUnused?'启用 dots':'停用 dots',v.dotsUnused)):
    k===fl?sel('florenceTask',[['<OCR>','只读文字'],['<OCR_WITH_REGION>','文字和位置']],v.florenceTask||'<OCR_WITH_REGION>','Florence 任务'):'';
  return tabs('runTarget',engines,k)+note(info)+job+
    row(btn('rtRun',k,'本机运行',false,off(l.busy||k===dots&&v.dotsUnused))+link('preflight.html','课前检查'))+
    note('取消只放弃新结果。若没有返回坐标，请查看原始输出。');
}
// 显示与改换起点使用同一条记录、同一个相交区域。
function peer(l,r,x,k){
  const rec=k===dots&&l.v.dotsUnused?null:k===r?.engine.name?r:latest(k);
  return {rec,z:matchPeer(r,x,rec,regionBBox,iou)};
}
function modelComparison(l,r){
  const v=l.v,which=v.which||'对框',st=r?scope(v,r):{};
  const menu=tabs('which',['对框','分步','记录','运行'],which);
  const {regs,x}=boxSelection(r,st.id,regionBBox);
  const peers=engines.map(([k,n])=>({k,n,...peer(l,r,x,k)}));
  const image=stageImage(l,r||{},x,regs,peers);
  const navigation=x?nav(regs,x,st):note('此记录无坐标。选一份有框的记录作起点。');
  let main;
  if(which==='运行')main=runControls(l);
  else if(which==='分步'){
    const b=x&&regionBBox(x),t=v.ppView||'裁切行';
    main=r?.engine.name!==pp?note('逐步输出取自 PP。可在同图记录里选 PP，或在运行页试读。'):
      tabs('ppView',['概率图','检测框','裁切行','文字'],t)+navigation+
      (t==='概率图'?tabs('heatLevel',[[0,'原值'],[.3,'大于 0.3'],[.7,'大于 0.7']],v.heatLevel||0):
        !b?'':t==='检测框'?answer('x, y, 宽, 高 · '+b.map(Math.round).join(' / ')):
          t==='裁切行'?showCrop(state.material.dataUrl,r.image,b,b[3]>b[2])+note('按原框裁出，竖行转向供查字。'):
            readParts(v,'linePart',chunks(x.text||'未返回文字',60)));
  }else if(which==='记录'){
    const k=v.metaTarget||pp,{rec,z}=peers.find(a=>a.k===k);
    const words=rec?[mode(rec)+' · '+rec.engine.date+' · '+Math.round(rec.engine.elapsed_ms||0)+' ms',
      rec.engine.version,z&&[z.y.id,z.y.class,'原序 '+z.y.order,regionBBox(z.y).map(Math.round).join(' / ')].join(' · '),
      z?.y.text||rec.raw?.generated||rec.raw?.text||rec.errors?.join(' ')||'没有对应文字'].filter(Boolean):[];
    main=tabs('metaTarget',engines,k)+navigation+(rec?readParts(v,'metaPart',words.flatMap(x=>chunks(x,66)))+btn('rtPeer',k,'用这份记录作起点'):note('同一页没有可用结果。'));
  }else{
    main=navigation+'<div class="rt-matches">'+peers.map(({n,k,rec,z})=>{
      const raw=String(rec?.raw?.generated||'').replace(/<\/?s>|<pad>/g,'');
      const msg=!rec?k===dots&&v.dotsUnused?'已停用':'未运行':!x?'起点无坐标':z?small(z.y.text||'只定位',12):
        rec.regions.some(y=>regionBBox(y))?'没有重叠框':'无坐标 '+small(raw,8);
      return '<div><b>'+n+'</b><span>'+E(msg)+'</span><em>'+(z?z.y===x?'原框':z.score.toFixed(3):'—')+'</em></div>';
    }).join('')+'</div>'+note('实线选原框，虚线取各模型交并比最大的正重叠框。只列开头，全文和顺序查“记录”。')+
    field('memo','记一处框或文字的不同',st.memo||'',false,80);
  }
  return spread(image,menu+main);
}
function field(k,label,value='',multi=false,max=20000){
  const attrs=' data-route-edit="'+k+'" aria-label="'+label+'" placeholder="'+label+'" maxlength="'+max+'"';
  return multi?'<textarea rows="3"'+attrs+'>'+E(value)+'</textarea>':'<input type="text"'+attrs+' value="'+E(value)+'">';
}

// 网页摘录、课件 API 和本机导入始终分列。只有主动选用的识读参加对校。
const draft=()=>state.through.draft;
const tierName=id=>REFERENCE_TIERS.find(t=>t.id===id)?.label||'来源待核';
const tied=s=>s.reading?.record.image.sha256===source()?.sha256&&s.reference?.image_sha256===source()?.sha256;
function comparison(l){
  const v=l.v,s=state.imports||{};
  if(!tied(s))return h('还缺哪份材料？')+
    note('当前页 · 识读'+(s.reading?.record.image.sha256===source().sha256?'已载入':'未载入')+'，参照'+(s.reference?.image_sha256===source().sha256?'已载入':'未载入'))+
    note('请在“录入”核对出处，分别载入同页的识读和参照。')+btn('rtExample','','试一组教学构造');
  const rows=sharedAlignment(),labels=l.p.ui_round2.classifications;
  const desc=note('参照 '+small(s.reference.source.citation||s.reference.source.filename,16)+' · '+tierName(s.reference.source.tier)+' ／ 识读 '+small(s.reading.source.filename,20));
  if(!coversReference(rows,s.reference.lines))return desc+note('参照行有遗漏或重复，请恢复原行序再对齐。恢复后清空旧分类。')+btn('rtResetMap','','恢复原行序');
  if(v.showMap){
    const {at,pages,items:[a]}=windowed(rows,v.pairPage,1);
    const choices=s.reference.lines.map((r,i)=>[r.id,(i+1)+' · '+small(r.text,18)]);
    if(a.reference_id==null)choices.unshift(['','无对应行']);
    const body=a.hypothesis_id==null?
      h('参照第 '+(s.reference.lines.findIndex(r=>r.id===a.reference_id)+1)+' 行 · 无对应识读')+
      answer(small(a.reference,26))+note('全行保留为漏读。若有对应识读，请到该识读行选此参照。'):
      h('识读第 '+(at+1)+' 行')+note(small(a.hypothesis,28))+
      sel('rtSwap',choices,a.reference_id??'','对应参照行')+
      note('选另一行即交换参照，清空旧分类。未配的参照行保留为漏读。');
    return desc+body+ranges('pairPage',at,pages,'行')+btn('rtMap','','回到差异');
  }
  let edits;
  try{edits=lineDifferences(rows,deltaRows);}catch{return desc+note('单行过长。请将两份文字拆成短行，或缩小样本。')+btn('rtMap','','逐行对齐');}
  const {at,pages,items:[a]}=windowed(edits,v.deltaPage,1);
  const marks=draft().apiDiscrepancies||{};
  const single=x=>!x?'∅':x===' '?'空格':x;
  return desc+(a?
    block(note((rows[a.line].hypothesis_id==null?'参照第 '+(s.reference.lines.findIndex(r=>r.id===rows[a.line].reference_id)+1)+' 行':'识读第 '+(a.line+1)+' 行')+' · '+({S:'替换',I:'多出',D:'漏掉'})[a.op]+' · 参照 → 识读')+
      answer(single(a.reference)+'　→　'+single(a.hypothesis))+
      note(rows[a.line].hypothesis_id==null?'无对应识读　'+small(rows[a.line].reference,12):
        '识读上下文　'+Array.from(rows[a.line].hypothesis).slice(Math.max(0,a.j-5),a.j+6).join('')))+
      row(sel('rtLabel',[['','待判断'],...labels.map(t=>[t,t])],marks[a.key]||'','差异分类')+
        btn('deltaPage',at-1,'上一处',false,off(!at))+'<b>'+(at+1)+' / '+pages+'</b>'+btn('deltaPage',at+1,'下一处',false,off(at+1===pages))):
    answer('按当前行对应，未见逐字差异。'))+
    row(btn('rtMap','','逐行对齐')+btn('rtDiffExport','','导出差异')+btn('rtExample','','教学构造'))+
    note('按行比较，先做 NFC 规范化。“改对”指擅改原书写法。只记差异，仍须核图。');
}
function inputPanel(l){
  const v=l.v,s=state.imports||{},isRef=v.inputKind==='参照',kind=isRef?'reference':'reading';
  const f=isRef?'refText':'transcript',u=isRef?s.reference:s.reading;
  const choices=full().map((t,j)=>[j,nameOf(t.engine.name)+' · '+mode(t)+' #'+(j+1)]);
  return tabs('inputKind',['识读','参照'],v.inputKind||'识读')+
    (isRef?row(sel('refTier',REFERENCE_TIERS.map(t=>[t.id,t.label]),v.refTier||'pending','参照来源层级')+field('citation','出处、版本和位置',v.citation,false,160)):
      choices.length?row(sel('sessionIdx',choices,v.sessionIdx??0,'取同图识读')+btn('rtSession','','采用记录')):'')+
    field(f,isRef?'粘贴参照，逐行分开':'粘贴识读，逐行分开',v[f],true)+
    row(btn('rtPaste',kind,'采用粘贴')+'<label class="rt-file">读入文件<input type="file" data-op="rtFile" accept=".txt,.json,.xml"></label>')+
    note((isRef?'参照支持纯文本、TEI、JSON。':'识读支持纯文本、统一 JSON、NDL、PAGE 和 ALTO。')+'请核实图文同页。'+
      (u?'已存 '+small(u.source.filename,16)+' · '+u.lines.length+' 行':'尚未载入'))+
    row(btn('workTab','对校','看差异')+btn('rtExample','','试一组教学构造'));
}
function apiPanel(l){
  const id=kimiProfile(l),v=l.v,W=window.W6Chat,img=source();
  if(!id)return note('模型接入组件尚未载入。可使用同图回放。');
  const ready=W.ready(id),vision=W.visionReady(id);
  return h('Kimi K3 · '+W.settings(id).model)+
    row('<button data-kimi="key">模型接入</button><button data-kimi="test" '+off(!ready||l.busy)+'>看图测试</button>')+
    note((vision?'已通过。':'先测试。')+'测试只发内置图「史德 7141」。当前图 '+img.width+' × '+img.height+' px。')+
    field('apiPrompt','识读提示词',v.apiPrompt??l.p.ui_round2.prompt,true,2048)+
    field('crop','[x,y,宽,高]，留空为整页',v.crop,false,90)+
    row('<label><input type="checkbox" data-api-consent '+off(!vision||l.busy)+'>同意将所选图像范围发给 Kimi K3</label>'+
      btn('rtSend','','现场识读',false,'disabled'))+note('请先确认材料允许外传。发送后无法撤回。');
}
function studies(l){
  const v=l.v,u=l.p.ui,i=Number(v.studyIndex||0);
  const all=[...u.stages.slice(0,2),{text:'乌拉圭档案 175 页。表现最好的通用模型，字符错误率中位数 1.72%，平均数 11.17%。还要查漏读、改写、补写和换名。',source:'Gardella 等，2026，§4–5。',url:'https://arxiv.org/abs/2607.24077'},...u.evidence];
  const a=all[i];
  return sel('studyIndex',['图像条件','找字位置','低错误率','过度古化','古籍幻觉'].map((t,j)=>[j,t]),i,'研究问题')+
    (i===0?answer('相对干净页　模拟 −3.34 分 ／ 实拍 −11.61 分'):h(['','识字之外还要查什么？','平均数掩盖了什么？','旧书一定用古字吗？','换字后为什么还读得通？'][i]))+
    readParts(v,'paperPart',[a.text,a.quote,a.source].filter(Boolean).flatMap(t=>chunks(t,86)))+
    row((a.url?link(a.url,'研究原文'):'')+(i===1?link('https://arxiv.org/abs/2606.13108','PP 论文'):'')+btn('workTab','例子','记两个例子'));
}
function proofreading(l,r){
  const v=l.v,t=v.workTab||'对校',st=r?scope(v,r):{},regs=r?.regions.filter(y=>regionBBox(y))||[];
  const x=regs.find(y=>y.id===st.id)||regs[0];
  const menu=tabs('workTab',['对校','录入','回答','网页','Kimi','研究','例子'],t);
  let content;
  if(t==='对校')content=v.demo?example(l):comparison(l);
  if(t==='录入')content=inputPanel(l);
  if(t==='Kimi')content=apiPanel(l);
  if(t==='回答'){
    const raw=r?.raw?.text||r?.raw?.generated||r?.regions.map(y=>y.text).join('\n');
    content=full().length?sel('rtResponse',full().map((y,i)=>[i,nameOf(y.engine.name)+' · '+mode(y)+' #'+(i+1)]),full().indexOf(r),'选择回答或同图记录')+
      note(nameOf(r.engine.name)+' · '+mode(r)+' · '+(x?'原图有框':'无坐标')+'。'+(r.errors?.[0]||''))+
      (x?nav(regs,x,st):'')+readParts(v,'answerPart',chunks(raw||'没有返回文字',76))+
      row(btn('rtUse','','作为识读')+btn('export','','导出本份')):note('暂无同图记录。');
  }
  if(t==='网页'){
    const k=v.webName||'gemini',pre='web-'+k;
    content=tabs('webName',[['gemini','Gemini'],['chatgpt','ChatGPT']],k)+
      field(pre+'-model','网页版型号与日期',v[pre+'-model'],false,96)+field(pre+'-text','在此粘贴同一范围的回答',v[pre+'-text'],true)+
      note('这两份网页摘录仅供并读，不自动用作识读或参照。可逐段对照。')+
      btn('rtWeb','','并读两份回答');
    if(v.webCompare)content=readParts(v,'gemPart',chunks(v['web-gemini-text']||'尚无摘录',42),'Gemini · '+small(v['web-gemini-model'],20))+
      readParts(v,'chatPart',chunks(v['web-chatgpt-text']||'尚无摘录',42),'ChatGPT · '+small(v['web-chatgpt-model'],20))+btn('rtWeb','','返回粘贴');
  }
  if(t==='研究')content=studies(l);
  if(t==='例子')content=h('原书里哪些字容易被“改对”？')+note('用两分钟想一想自己读过的材料。各留一处原写和一种可能的改写。')+
    field('risk1','例一，原写与改写',v.risk1,false,160)+field('risk2','例二，原写与改写',v.risk2,false,160);
  return spread(pageImage(l,r,x,t==='回答'?regs:[]).replace('点框选取 · ',t==='回答'?'点框选取 · ':''),menu+content);
}

function trial(l,r){
  const v=l.v,st=r?scope(v,r):{},regs=r?.regions.filter(y=>regionBBox(y)&&typeof y.text==='string')||[];
  const x=regs.find(y=>y.id===st.id)||regs[0];
  const links=[[ndl,'NDL'],[pp,'PP']].map(([k,name])=>{
    const base=k===r?.engine.name?r:latest(k);
    const z=base===r&&x?{y:x}:matchByBox(x,base?.regions.filter(y=>typeof y.text==='string')||[],regionBBox,iou);
    return note(name+' · '+(base?mode(base)+'　'+(z?small(z.y.text,18):'无对应文字框'):'无记录'));
  });
  const sample=v.hand?v.script==='latin'?'folger_la2':v.script==='ja'?'tamagaki':'dunhuang_p2510':'shide_public';
  return spread(pageImage(l,r,x,regs),toolMenu(v)+
    row(btn('load',sample,'换建议样本')+btn('rtBoth','','本机试读两种')+link('preflight.html','课前检查'))+
    (x?nav(regs,x,st):note('当前页没有带框的识读。'))+block(links.join(''))+
    note('同图最大重叠框，仅列开头。样本只供练习。NDL、PP 需先缓存，不能代替专门的手写模型。'));
}
function toolMenu(v){return tabs('toolTab',['选工具','试一页','竞赛'],v.toolTab||'选工具');}
function competition(l){
  const v=l.v,comp=DATA.competition,i=Number(v.contest||0);
  const {at,pages,items}=windowed(comp.rows.filter(r=>!r.baseline&&!r.medusa),v.teamPage,3);
  const show=[...comp.rows.filter(r=>r.baseline||r.medusa),...items];
  const bars=show.map(r=>{
    const val=r.cer[i],name=r.medusa?'MEDUSA':r.baseline?'Kraken 基线':r.team;
    return '<div class="'+(r.medusa?'med':r.baseline?'base':'')+'"><span>'+E(name)+'</span><i><u style="width:'+(val||0)*2+'%"></u></i><b>'+(val==null?'未交':val.toFixed(2))+'</b></div>';
  }).join('');
  return spread('<div class="rt-bars">'+bars+'</div>'+note('字符错误率（%） · 刻度 0 至 50 · 越低越好'),
    toolMenu(v)+h(comp.tasks[i])+tabs('contest',[[0,'已见语言'],[1,'奥克语'],[2,'捷克语']],i)+
    ranges('teamPage',at,pages,'组')+note('各队最佳提交。保留基线与 MEDUSA，逾期另标。MEDUSA 按行识读，成绩不能直接推到整页。名次待核。')+
    link(comp.url,'CMMHWR 2026 结果'));
}
const conditions=[['hand','手写'],['vertical','竖排'],['complex','复杂版面'],['coords','要坐标'],['private','禁上传'],['offline','离线']];
function toolChoice(l,r){
  const v=l.v;
  if(v.toolTab==='试一页')return trial(l,r);
  if(v.toolTab==='竞赛')return competition(l);
  const matches=candidates(DATA.toolRules,v),a=matches.find(t=>t.id===v.rule)||matches[0];
  const left=block(h('你的材料怎样写成？')+tabs('script',[['zh','中文'],['ja','日文'],['latin','拉丁字母'],['other','其他']],v.script||'zh')+
    '<div class="rt-conditions">'+conditions.map(([key,t])=>btn('rtCondition',key,(v[key]?'✓ ':'')+t,v[key])).join('')+'</div>'+
    note(v.vertical?'竖排另查转向、右起与双行小注。':'横排也要核对分栏和读序。'));
  return spread(left,toolMenu(v)+(a?
    sel('rule',matches.map(x=>[x.id,x.id+' · '+x.tool]),a.id,'候选起点')+h(a.tool)+note(a.reason)+
    '<div class="rt-criteria">'+[['坐标',a.coordinates],['离线',a.offline],['复现',a.reproducible]].map(([k,s])=>'<p><b>'+k+'</b>'+E(s)+'</p>').join('')+'</div>'+
    note('共 '+matches.length+' 个起点 · 讲义 3.4 与课程比较规则。竖排只提示查法，先核一小页。'):
    answer('没有符合这组条件的起点。')+note('先留一页人工转录，核实工具能否处理该文字。')));
}
function checkList(l){
  const v=l.v,i=Number(v.category||0),c=l.p.ui_round2.categories[i],ex=EXAMPLES[i],d=draft();
  const notes=['写本彩照带有色卡和比例尺。印本扫描只余黑白。两页内容不同，只能比较成像方式。','同一局部作旋转与透视模拟。进入几何实验，比较同一页变形前后的框。','两份材料都是竖排，留意正文行和小注的走向。','放大到像素，沿笔画边缘找锯齿和缺口。','对照下缘残纸和露出的衬底，再看印文压住哪里。','假名连绵，怎样划出一个字的范围？','双行小注挤在正文之间。先分开大小字，再查读序。','德与徳都在字表里。只凭一次输出，还不知道模型为何选中了其中一个。'];
  const names=[...new Set(ex.shots.map(([k])=>IMG[k].label))].join(' ／ ');
  const on=d.interference[i],value=on?d.severity[i]:0;
  const shots='<div class="rt-shots">'+ex.shots.map(shot).join('')+'</div>';
  const switcher=sel('category',l.p.ui_round2.categories.map((a,j)=>[j,(j+1)+' · '+a.name]),i,'八类干扰');
  return spread(shots+note(names)+row([...new Set(ex.shots.map(([k])=>k))].map((k,j)=>link('assets/materials/'+IMG[k].file,'原图'+(j+1))).join('')),
    tabs('geoTab',['八类自查','几何实验'],v.geoTab||'八类自查')+row(switcher+(i>1?'<a href="#'+ex.page+'">去 '+ex.page+'</a>':''))+
    note(c.definition)+note(notes[i])+h('我的材料 · 已标 '+d.interference.filter(Boolean).length+' 类')+
    '<div class="rt-marks">'+d.interference.map((flag,j)=>btn('category',j,(j+1)+' · '+(flag?d.severity[j]:'—'),i===j)).join('')+'</div>'+
    row(list([[0,'无'],[1,'轻'],[2,'中'],[3,'重']],'rtSeverity',value)+btn('rtList','','导出清单'))+
    note('横条按讲义编号列出八类与程度。选择轻、中或重即勾选，带到 D18 与贯穿草稿。'),'rt-check');
}
function detectionImage(m,r,label){
  return '<figure><svg viewBox="0 0 '+m.image.width+' '+m.image.height+'" role="img" aria-label="'+label+'">'+
    '<image href="'+E(m.dataUrl)+'" width="100%" height="100%"/>'+
    (r?.regions||[]).map(y=>{
      const b=regionBBox(y);
      return b?'<rect x="'+b[0]+'" y="'+b[1]+'" width="'+b[2]+'" height="'+b[3]+'" fill="none" stroke="#b63813" vector-effect="non-scaling-stroke" stroke-width="1.4"/>':'';
    }).join('')+'</svg><figcaption>'+label+' · '+(r?r.regions.length+' 框':'未检测')+'</figcaption></figure>';
}
const keyFor=v=>geometryKey(source(),v.angle,v.perspective);
const detected=v=>state.records.findLast(r=>follows(r,source(),v.angle,v.perspective));
function geometry(l,r){
  const v=l.v,rec=detected(v),m=l.derived?.key===keyFor(v)?l.derived.material:null;
  const slider=(k,label,a,b,step)=>'<label>'+label+' <input type="range" data-geo="'+k+'" aria-label="'+label+'" min="'+a+'" max="'+b+'" step="'+step+'" value="'+(v[k]||0)+'"><output>'+(v[k]||0)+'</output></label>';
  const plate='<div class="rt-images">'+detectionImage(state.material,r,'原图')+'<div data-derived>'+(m?detectionImage(m,rec,'变形'):'准备变形图…')+'</div></div>';
  return spread(plate+note(small(source().source.identity,45)),tabs('geoTab',['八类自查','几何实验'],v.geoTab)+
    h('倾斜之后，哪一框变了？')+slider('angle','旋转度数',-20,20,1)+slider('perspective','透视参数',-.35,.35,.01)+
    row(btn('rtReset','','复原')+btn('rtTilt','','转 6°')+btn('rtDetect','','重跑检测',false,off(l.busy))+
      btn('rtAuto','','松开重跑',v.autoDetect))+
    answer(rec?'PP · 变形后 '+rec.regions.length+' 框':'当前参数尚未检测')+
    note('原图'+(r?'取 PP '+mode(r):'未识读')+'。先透视再旋转，越界裁去。检测框数不代表正确率。')+
    row(btn('rtPNG','','存派生图')+btn('rtJSON','','存检测与参数',false,off(!rec))+link('preflight.html','课前检查')));
}
export function routeBody(l,r){
  if(l.p.id==='D10')return routeMap(l);
  if(!source())return spread(h('页影未载入'),btn('resources','','材料与记录')+btn('retry','','重试'));
  if(l.p.id==='D11')return modelComparison(l,r);
  if(l.p.id==='D12')return proofreading(l,r);
  if(l.p.id==='D14')return toolChoice(l,r);
  return l.v.geoTab==='几何实验'?geometry(l,r):checkList(l);
}

async function storeReading(l,reading){
  if(!reading.lines.length||!reading.lines.some(x=>x.text.trim()))throw Error('没有可对齐的文字，旧识读保留。');
  if(reading.record.image.sha256!==source()?.sha256)throw Error('页影不同，旧识读保留。');
  const old=state.imports||{};
  state.imports={reading,mapping:{},reference:old.reference?.image_sha256===source().sha256?old.reference:undefined};
  await updated(l,'识读');
}
async function updated(l,what){
  draft().apiDiscrepancies={};
  l.v.deltaPage=l.v.pairPage=0;l.v.demo=l.v.showMap=false;
  await synchronize();l.status=what+'已更新，旧分类已清空。';
}
async function useRecord(l,r){
  if(!r)throw Error('没有可用记录');
  const reading=parseReading(JSON.stringify(r),nameOf(r.engine.name)+' · '+mode(r)+'.json',r);
  await storeReading(l,reading);
}
async function importText(l,kind,file){
  const v=l.v,im=source(),ref=kind==='reference';
  const name=file?.name||(ref?'粘贴参照':'粘贴识读')+'.txt',text=file?await file.text():v[ref?'refText':'transcript']||'';
  if(im.sha256!==source()?.sha256)throw Error('页影已换，请重选。');
  if(!ref){
    const reading=parseReading(text,name,S.meta('manual','保存结果回放','导入，来源待核'));
    await storeReading(l,reading);return;
  }
  const reference=parseReference(text,name,{tier:v.refTier||'pending',citation:v.citation||''});
  reference.image_sha256=im.sha256;
  const a=state.imports?.reading;
  state.imports={reading:a?.record.image.sha256===im.sha256?a:undefined,reference,mapping:{}};
  await updated(l,'参照');
}
function example(l){
  const v=l.v;
  return h('教学构造 · 校对两种写法')+
    block(note('参照　史德　　模拟识读　史徳')+answer('德　→　徳'))+
    sel('demoMark',[['','先选一种判断'],...l.p.ui_round2.classifications.map(x=>[x,x])],v.demoMark||'','示例分类')+
    note(v.demoMark?'只看两串字，还不知道是否“改对”。要回到具体版本查字形。':'本例只练习判断，未改动已存的两份材料。')+
    btn('rtExample','','返回自己的对校');
}
async function derive(l){
  const v=l.v,key=keyFor(v);
  if(l.derived?.key===key)return l.derived.material;
  const m=state.material,im=m.image,rotation=Number(v.angle||0),perspective=Number(v.perspective||0);
  const {canvas,imageData}=await S.pixels(m);
  const out=transformImage(imageData,{rotation,perspective});
  if(rotation||perspective)canvas.getContext('2d').putImageData(new ImageData(out.data,out.width,out.height),0,0);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve));
  const material=await S.materialFromBlob(blob,{id:im.source.material_id,public:!im.local_only,identity:im.source.identity,page_systems:im.source.page_systems},'变形页.png');
  material.image.transform={...out.transform,parent_sha256:im.sha256};
  if(source()&&key===keyFor(v))l.derived={key,material};
  return material;
}
async function run(l,k,id){
  l.job=new AbortController();
  const signal=l.job.signal,v=l.v;
  const progress=text=>{const s=l.querySelector('[role=status]');if(s&&!signal.aborted)s.textContent=text;};
  try{
    await l.guarded(async()=>{
      const m=state.material;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const check=()=>{if(signal.aborted||source()?.sha256!==m.image.sha256)throw Error('已放弃本次操作。');};
      check();
      if(k==='rtDetect'){
        const material=await derive(l);check();
        const rec=await S.runEngine(pp,progress,{material,signal,detectOnly:true,pageId:'D15'});
        l.status='本机检测完成 · '+rec.regions.length+' 框。';
      }else if(k==='rtBoth'){
        const outcomes=[];
        for(const name of [ndl,pp]){
          check();
          try{
            const rec=await S.runEngine(name,progress,{material:m,signal,pageId:'D14'});
            pick(v,rec);outcomes.push(nameOf(name)+' 完成');
          }catch{check();outcomes.push(nameOf(name)+' 未完成，请查缓存及环境');}
        }
        l.status=outcomes.join(' ／ ');
      }else{
        const rec=id===dots?await S.runDots(v.dotsMode||'layout_all',180,signal):
          await S.runEngine(id,progress,{material:m,signal,pageId:'D11',task:v.florenceTask||'<OCR_WITH_REGION>'});
        pick(v,rec);v.which='对框';l.status='本机运行完成 · '+rec.regions.length+' 个区域。';
      }
    });
  }finally{l.job=null;}
}
export async function routeOp(l,r,st,k,val,file){
  const v=l.v;
  switch(k){
    case 'rtStudy':v.showStudy=!v.showStudy;v.studyPart=0;break;
    case 'rtAdvance':case 'routeIndex':v.routeIndex=+val;v.studyPart=0;break;
    case 'rtPeer':{
      const {x}=boxSelection(r,st.id,regionBBox);
      const {rec,z}=peer(l,r,x,val);
      if(rec){
        pick(v,rec);
        if(z)scope(v,rec).id=z.y.id;
        else l.status='没有重叠框，请另选起点。';
        v.which='对框';v.linePart=v.metaPart=0;
        l.nextFocus={op:'which',val:'对框'};
      }
      break;
    }
    case 'rtSkip':{
      v.dotsUnused=!v.dotsUnused;
      if(v.dotsUnused&&r?.engine.name===dots){
        const next=routeRecord(l,full());
        if(next){
          const {x}=boxSelection(r,st.id,regionBBox);
          const z=matchPeer(r,x,next,regionBBox,iou);
          pick(v,next);
          if(z)scope(v,next).id=z.y.id;
          l.status='已改用 '+nameOf(next.engine.name)+(z?' 的重叠框。':'，请另选起点。');
        }else l.status='没有其他记录，可重新启用 dots。';
      }
      v.linePart=v.metaPart=0;break;
    }
    case 'rtHealth':l.health=await S.dotsHealth();break;
    case 'rtRun':case 'rtBoth':case 'rtDetect':await run(l,k,val);break;
    case 'pick':case 'record':v.metaPart=v.linePart=0;return false;
    case 'metaTarget':v.metaPart=0;v.metaTarget=val;break;
    case 'rtCondition':v[val]=!v[val];delete v.rule;break;
    case 'script':v.script=val;delete v.rule;break;
    case 'rtFile':if(file)await importText(l,v.inputKind==='参照'?'reference':'reading',file);break;
    case 'rtPaste':await importText(l,val);break;
    case 'rtSession':await useRecord(l,full()[v.sessionIdx??0]);break;
    case 'rtUse':await useRecord(l,r);v.workTab='对校';break;
    case 'rtResponse':v.responseKey=pageKey(full()[+val]);v.answerPart=0;break;
    case 'rtExample':v.demo=!v.demo;v.workTab='对校';break;
    case 'rtMap':v.showMap=!v.showMap;break;
    case 'rtWeb':v.webCompare=!v.webCompare;v.gemPart=v.chatPart=0;break;
    case 'studyIndex':v.studyIndex=val;v.paperPart=0;break;
    case 'rtResetMap':state.imports.mapping={};await updated(l,'原行序');break;
    case 'rtSwap':{
      const rows=sharedAlignment(),at=windowed(rows,v.pairPage,1).at;
      if(!coversReference(rows,state.imports.reference.lines))throw Error('先恢复原行序。');
      state.imports.mapping=nextMapping(rows,at,val);await updated(l,'行对应');v.pairPage=at;v.showMap=true;break;
    }
    case 'rtLabel':case 'rtDiffExport':{
      if(!tied(state.imports))throw Error('请先核对识读和参照。');
      const rows=sharedAlignment();
      if(!coversReference(rows,state.imports.reference.lines))throw Error('参照行有遗漏或重复，请先恢复原行序。');
      const edits=lineDifferences(rows,deltaRows),a=windowed(edits,v.deltaPage,1).items[0];
      if(k==='rtLabel'){
        (draft().apiDiscrepancies||={})[a.key]=val;await save();
      }else download('week06-differences.json',JSON.stringify({candidate:true,image:source().sha256,
        reading:state.imports.reading.source,reference:state.imports.reference.source,lines:rows,
        differences:edits.map(x=>({...x,label:draft().apiDiscrepancies?.[x.key]||''}))},null,2),'application/json');
      break;
    }
    case 'rtSend':{
      const id=kimiProfile(l),bbox=validCrop(v.crop,source());
      if(!l.querySelector('[data-api-consent]')?.checked||!window.W6Chat.visionReady(id))throw Error('先通过看图测试并同意本次发送。');
      await l.guarded(async()=>{
        const rec=await S.cloudOCR({profileId:id,bbox,consent:true,instruction:v.apiPrompt??l.p.ui_round2.prompt});
        v.responseKey=pageKey(rec);v.workTab='回答';v.answerPart=0;
        await useRecord(l,rec);
      });break;
    }
    case 'rtSeverity':severity(draft(),Number(v.category||0),+val);await save();break;
    case 'rtList':download('week06-checklist.json',JSON.stringify({candidate:true,interference:draft().interference,severity:draft().severity,date:new Date().toISOString()}),'application/json');break;
    case 'rtReset':case 'rtTilt':v.angle=k==='rtTilt'?6:0;v.perspective=0;if(v.autoDetect)await run(l,'rtDetect');break;
    case 'rtAuto':v.autoDetect=!v.autoDetect;break;
    case 'rtPNG':{
      const m=await derive(l),a=document.createElement('a');a.href=m.dataUrl;a.download='week06-derived.png';a.click();break;
    }
    case 'rtJSON':download('week06-detection.json',JSON.stringify(detected(v)),'application/json');break;
    default:return false;
  }
  return true;
}
export function routeHydrate(l){
  const v=l.v;
  if(l.p.id==='D12'&&v.workTab==='Kimi'){
    hydrateKimi(l);
    const consent=l.querySelector('[data-api-consent]');
    if(consent)consent.onchange=()=>{l.querySelector('[data-op=rtSend]').disabled=!consent.checked;};
  }
  for(const a of l.querySelectorAll('[data-route-edit]')){
    a.oninput=()=>{
      const k=a.dataset.routeEdit;
      if(k==='memo'&&l.visionRecord)scope(v,l.visionRecord).memo=a.value;
      else v[k]=a.value;
      const consent=l.querySelector('[data-api-consent]');
      if(consent){consent.checked=false;l.querySelector('[data-op=rtSend]').disabled=true;}
      l.persist();
    };
  }
  const heat=l.querySelector('.rt-heat');
  if(heat){
    const p=l.visionRecord.raw.probability;
    heat.width=p.width;heat.height=p.height;
    const bytes=+v.heatLevel?threshold(p.data,+v.heatLevel).buffer:new Uint8ClampedArray(p.data.length*4);
    if(!+v.heatLevel)p.data.forEach((n,i)=>{bytes.fill(n*255,i*4,i*4+3);bytes[i*4+3]=255;});
    heat.getContext('2d').putImageData(new ImageData(bytes,p.width,p.height),0,0);
  }
  const plate=l.querySelector('[data-derived]');
  if(plate){
    const preview=async()=>{
      const key=keyFor(v);
      try{
        const m=await derive(l);
        if(plate.isConnected&&key===keyFor(v))plate.innerHTML=detectionImage(m,detected(v),'变形');
      }catch{if(plate.isConnected)plate.textContent='变形失败，请检查图像。';}
    };
    if(!l.derived||l.derived.key!==keyFor(v))preview();
    for(const a of l.querySelectorAll('[data-geo]')){
      a.disabled=l.busy;
      a.oninput=()=>{
        v[a.dataset.geo]=Number(a.value);a.nextElementSibling.value=a.value;l.persist();
        l.querySelector('.folio-answer').textContent='正在调整，松开查看当前参数';
        plate.textContent='调整中…';
        clearTimeout(l.previewTimer);l.previewTimer=setTimeout(preview,110);
      };
      a.onchange=async()=>{
        clearTimeout(l.previewTimer);
        if(v.autoDetect&&!l.busy)await run(l,'rtDetect');
        l.render();l.querySelector('[data-geo="'+a.dataset.geo+'"]')?.focus({preventScroll:true});
      };
    }
  }
}
