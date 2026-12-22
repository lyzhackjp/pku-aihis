// 候选，未经教师确认。保存原样文本，所有练习只改变视图。
export const pageKey = r => JSON.stringify([r.image.sha256,r.engine.name,r.engine.date,
  r.default_replay,r.source_file?.sha256,r.replayed_at,r.engine.params?.detectOnly]);
export function choose(records, sha, wanted, engine) {
  const same = records.filter(r=>r.image.sha256===sha && !r.engine.params?.experiment);
  return same.find(r=>pageKey(r)===wanted) ||
    same.filter(r=>r.engine.name===engine && !r.engine.params?.detectOnly).at(-1) || same.at(-1);
}
export function marked(ids,id) {
  return ids.includes(id) ? ids.filter(v=>v!==id) : ids.concat(id);
}
export function chunks(text,n=70) {
  const a=Array.from(String(text??''));
  const out=[];
  for(let i=0;i<a.length;){
    let end=Math.min(i+n,a.length);
    // 先在句末或分句处换段，避免只把几个字留到下一屏。
    if(end<a.length&&n>=20){
      const low=i+Math.floor(n*.42),high=Math.min(end,a.length-Math.floor(n*.26));
      let cut=high;
      for(const stop of [/[。？！；]/,/[，、]/]){
        cut=high;
        while(cut>low&&!stop.test(a[cut-1]))cut--;
        if(cut>low)break;
      }
      end=cut>low?cut:high;
    }
    if(end<a.length&&/[A-Za-z_]/.test(a[end])){
      let cut=end;
      while(cut>i&&/[A-Za-z_]/.test(a[cut-1]))cut--;
      if(cut>i)end=cut;
    }
    out.push(a.slice(i,end).join(''));i=end;
  }
  return out;
}
export function threshold(data,value) {
  const buffer=new Uint8ClampedArray(data.length*4);
  let count=0;
  for(let i=0;i<data.length;i++){
    const on=data[i]>value;
    if(on)count++;
    buffer.fill(on?255:0,4*i,4*i+3);
    buffer[4*i+3]=255;
  }
  return {buffer,count};
}
export const cases=[
  ['字认错','分类','看同一位置上哪些字排在前面。识读一行还要把逐位判断连成序列。'],
  ['页码归入正文','检测','核对页码框的类别。PP 只找文字区域，不能据此说它把页码判成了正文。'],
  ['正文被切断','定位','框的边界决定送去识读的范围。可用 PP 把标题拆成两框的例子对照。'],
  ['圈点消失','分割','先看小点能否越过阈值，还要核对字表、裁切和录文规范。单凭输出不能判定原因。'],
  ['振假名的读序','其他','先读哪行、小字接在哪里，需要在区域之间另排先后。']
];
export function example(r,i) {
  if(!r?.default_replay || r.replayed_at)return;
  const ids=r.engine.name==='pp-ocrv6'?['line-7','line-12','line-10','line-9']:['line-4','line-11','line-0','line-1'];
  return r.regions.find(x=>x.id===ids[i]);
}
export function windowed(list,offset,size) {
  const pages=Math.max(1,Math.ceil(list.length/size));
  const at=Math.max(0,Math.min(offset||0,pages-1));
  return {pages,at,items:list.slice(at*size,(at+1)*size)};
}

// 查词只覆盖当前面板一层。原分组、材料和分段在原来的视图字段中保留。
export function openPanel(v,name,key){
  if(name==='word'&&v.panel&&v.panel!=='word')v.underWord={panel:v.panel,origin:v.origin};
  else delete v.underWord;
  v.origin=key;
  v.panel=name;
  const field={word:'wordPart',catalog:'classPage',origin:'sourcePart',guide:'guidePart',raw:'rawPart',resources:'comparePart'}[name];
  if(field)v[field]=0;
}
export function closePanel(v,first=false){
  const focus=v.origin,below=v.underWord;
  delete v.underWord;
  if(below&&v.panel==='word'){
    v.origin=below.origin;
    if(!first){v.panel=below.panel;return focus;}
  }
  delete v.panel;
  delete v.origin;
  return first&&below?below.origin:focus;
}

// 裁切仅使用框内坐标。很长的无字框也分段放大，保留整框的原始读数。
export function cutPart(box,length,segment=0){
  const vertical=!!box&&box[3]>=box[2],axis=vertical?1:0;
  const extent=box?.[axis+2],breadth=box?.[3-axis];
  const count=length?Math.ceil(length/6):extent>0&&breadth>0?Math.min(100,Math.ceil(extent/breadth/7)):1;
  const i=Math.max(0,Math.min(segment,count-1)),crop=box&&[...box];
  if(crop&&count>1){
    const start=length?6*i/length:i/count;
    const end=length?Math.min(1,6*(i+1)/length):(i+1)/count;
    crop[axis]=box[axis]+extent*start;
    crop[axis+2]=extent*(end-start);
  }
  return {crop,vertical,count,i,offset:i*6};
}
